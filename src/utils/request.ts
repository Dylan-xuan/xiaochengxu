import { BASE_URL, REQUEST_TIMEOUT, STORAGE_KEYS } from '@/config'
import type { ApiResponse } from '@/types'
import { getStorage, removeStorage } from '@/utils/storage'

type HttpMethod = 'GET' | 'POST' | 'PUT' | 'DELETE'

export interface RequestOptions {
  url: string
  method?: HttpMethod
  data?: Record<string, unknown> | unknown
  header?: Record<string, string>
  /** 是否携带 token，默认 true */
  auth?: boolean
  /** 是否显示 loading，默认 false */
  loading?: boolean
  loadingText?: string
}

function buildUrl(url: string) {
  if (/^https?:\/\//i.test(url))
    return url
  return `${BASE_URL.replace(/\/$/, '')}/${url.replace(/^\//, '')}`
}

function handleUnauthorized() {
  removeStorage(STORAGE_KEYS.token)
  removeStorage(STORAGE_KEYS.userInfo)
  uni.showToast({ title: '请先登录', icon: 'none' })
  uni.navigateTo({ url: '/pages/login/index' })
}

export function request<T = unknown>(options: RequestOptions): Promise<T> {
  const {
    url,
    method = 'GET',
    data,
    header = {},
    auth = true,
    loading = false,
    loadingText = '加载中',
  } = options

  if (loading) {
    uni.showLoading({ title: loadingText, mask: true })
  }

  const token = getStorage<string>(STORAGE_KEYS.token)
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...header,
  }

  if (auth && token) {
    headers.Authorization = `Bearer ${token}`
  }

  return new Promise((resolve, reject) => {
    uni.request({
      url: buildUrl(url),
      method,
      data: data as UniApp.RequestOptions['data'],
      header: headers,
      timeout: REQUEST_TIMEOUT,
      success: (res) => {
        const statusCode = res.statusCode || 0
        if (statusCode === 401) {
          handleUnauthorized()
          reject(new Error('未授权'))
          return
        }

        if (statusCode < 200 || statusCode >= 300) {
          uni.showToast({ title: `请求失败(${statusCode})`, icon: 'none' })
          reject(new Error(`HTTP ${statusCode}`))
          return
        }

        const body = res.data as ApiResponse<T>
        // 按后端约定调整：这里假设 code === 0 为成功
        if (body && typeof body === 'object' && 'code' in body) {
          if (body.code === 0) {
            resolve(body.data)
            return
          }
          uni.showToast({ title: body.message || '业务错误', icon: 'none' })
          reject(body)
          return
        }

        resolve(res.data as T)
      },
      fail: (err) => {
        uni.showToast({ title: '网络异常', icon: 'none' })
        reject(err)
      },
      complete: () => {
        if (loading)
          uni.hideLoading()
      },
    })
  })
}

export const http = {
  get<T>(url: string, data?: Record<string, unknown>, options?: Omit<RequestOptions, 'url' | 'method' | 'data'>) {
    return request<T>({ url, method: 'GET', data, ...options })
  },
  post<T>(url: string, data?: Record<string, unknown>, options?: Omit<RequestOptions, 'url' | 'method' | 'data'>) {
    return request<T>({ url, method: 'POST', data, ...options })
  },
  put<T>(url: string, data?: Record<string, unknown>, options?: Omit<RequestOptions, 'url' | 'method' | 'data'>) {
    return request<T>({ url, method: 'PUT', data, ...options })
  },
  delete<T>(url: string, data?: Record<string, unknown>, options?: Omit<RequestOptions, 'url' | 'method' | 'data'>) {
    return request<T>({ url, method: 'DELETE', data, ...options })
  },
}
