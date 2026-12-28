/** 活动分类 */
export type ActivityCategory = 'all' | 'boardgame' | 'cycling' | 'frisbee' | 'coffee'

/** 同城活动 */
export interface ActivityItem {
  id: string
  title: string
  category: Exclude<ActivityCategory, 'all'>
  coverColor: string
  coverLabel: string
  district: string
  timeText: string
  remainSeats: number
  totalSeats: number
  feeText: string
}
