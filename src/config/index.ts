/** 应用基础配置 */

export const APP_NAME = '上海姻缘'

/** 接口根地址，按环境区分 */
export const BASE_URL = import.meta.env.VITE_BASE_URL || 'https://api.example.com'

/** 请求超时（毫秒） */
export const REQUEST_TIMEOUT = 15000

/** 本地存储 key */
export const STORAGE_KEYS = {
  token: 'TOKEN',
  userInfo: 'USER_INFO',
} as const
