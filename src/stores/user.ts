import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { loginByWeixinCode, logoutUniId } from '@/api/user'
import { STORAGE_KEYS } from '@/config'
import type { UserInfo } from '@/types'
import { getStorage, removeStorage, setStorage } from '@/utils/storage'

export const useUserStore = defineStore('user', () => {
  const token = ref<string>(getStorage<string>(STORAGE_KEYS.token, '') || '')
  const userInfo = ref<UserInfo | null>(getStorage<UserInfo>(STORAGE_KEYS.userInfo))

  const isLogin = computed(() => Boolean(token.value))

  function setToken(value: string) {
    token.value = value
    setStorage(STORAGE_KEYS.token, value)
  }

  function setUserInfo(info: UserInfo | null) {
    userInfo.value = info
    if (info)
      setStorage(STORAGE_KEYS.userInfo, info)
    else
      removeStorage(STORAGE_KEYS.userInfo)
  }

  function loginPreview() {
    setToken('preview-token')
    setUserInfo({
      id: 'preview',
      nickname: '上海用户',
      avatar: '/static/logo.svg',
    })
  }

  async function loginWithWeixin() {
    const { code } = await new Promise<UniApp.LoginRes>((resolve, reject) => {
      uni.login({
        provider: 'weixin',
        success: resolve,
        fail: reject,
      })
    })

    if (!code)
      throw new Error('未获取到微信登录凭证')

    const result = await loginByWeixinCode(code)
    setToken(result.token)
    setUserInfo(result.userInfo)
    return result
  }

  async function logout() {
    if (token.value && token.value !== 'preview-token')
      await logoutUniId()

    token.value = ''
    userInfo.value = null
    removeStorage(STORAGE_KEYS.token)
    removeStorage(STORAGE_KEYS.userInfo)
  }

  return {
    token,
    userInfo,
    isLogin,
    setToken,
    setUserInfo,
    loginPreview,
    loginWithWeixin,
    logout,
  }
})
