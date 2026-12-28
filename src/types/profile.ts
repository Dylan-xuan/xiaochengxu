/** 推荐用户，字段与云对象 meet.today 返回一致 */
export interface MeetProfile {
  id: string
  /** 首页展示名，当前使用英文名 */
  nickname: string
  age: number
  height: number
  /** 头像色块 */
  avatarColor: string
  /** 展示标签：区域 / 学历 / 户籍 / 房产等 */
  tags: string[]
  /** 一句话简介 */
  intro: string
  /** 职业 */
  job: string
  /** 期望结婚时间 */
  marryPlan: string
  /** 更完整的自我介绍 */
  about: string
  /** 为什么推这个人 */
  matchReason: string
}
