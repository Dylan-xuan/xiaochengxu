import { APP_NAME } from '@/config'

/** 设置导航栏标题 */
export function usePageTitle(title = APP_NAME) {
  uni.setNavigationBarTitle({ title })
}
