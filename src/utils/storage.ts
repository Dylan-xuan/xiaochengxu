/** 本地缓存封装 */

export function getStorage<T>(key: string, defaultValue: T | null = null): T | null {
  try {
    const value = uni.getStorageSync(key)
    return (value === '' || value === undefined || value === null) ? defaultValue : (value as T)
  }
  catch {
    return defaultValue
  }
}

export function setStorage(key: string, value: unknown) {
  uni.setStorageSync(key, value)
}

export function removeStorage(key: string) {
  uni.removeStorageSync(key)
}

export function clearStorage() {
  uni.clearStorageSync()
}
