import type { UserInfo } from '@/types'

interface UniIdLoginResult {
  errCode: number | string
  errMsg?: string
  uid?: string
  newToken?: {
    token: string
    tokenExpired: number
  }
}

function getUniIdCo() {
  return uniCloud.importObject('uni-id-co', {
    customUI: true,
  })
}

/** 用微信 code 向云端换取登录 token */
export async function loginByWeixinCode(code: string) {
  const uniIdCo = getUniIdCo()
  const res = await uniIdCo.loginByWeixin({ code }) as UniIdLoginResult
  if (!res || (res.errCode !== 0 && res.errCode !== '0') || !res.uid || !res.newToken?.token)
    throw new Error(res?.errMsg || '微信登录失败')

  const userInfo: UserInfo = {
    id: res.uid,
    nickname: '微信用户',
    avatar: '/static/logo.svg',
  }

  return {
    token: res.newToken.token,
    userInfo,
  }
}

/** 退出云端登录态 */
export async function logoutUniId() {
  try {
    const uniIdCo = getUniIdCo()
    await uniIdCo.logout()
  }
  catch (error) {
    console.warn('uni-id logout skipped', error)
  }
}
