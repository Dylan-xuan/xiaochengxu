import type { MeetProfile } from '@/types/profile'

export type MeetActionType = 'like' | 'skip' | 'apply'

export interface MeetTodayResult {
  date: string
  total: number
  viewed: number
  finished: boolean
  canRefresh: boolean
  list: MeetProfile[]
}

export interface MeetActionResult {
  profileId: string
  type: MeetActionType
  remainCount: number
  finished: boolean
}

interface CloudResult<T> {
  errCode: number | string
  errMsg: string
  data: T
}

function getMeetObject() {
  return uniCloud.importObject('meet', {
    customUI: true,
  })
}

/** 拉取今日缘分 */
export async function fetchMeetToday() {
  const meet = getMeetObject()
  const res = await meet.today() as CloudResult<MeetTodayResult>
  if (!res?.data)
    throw new Error(res?.errMsg || '今日缘分加载失败')
  return res.data
}

/** 今日看完后再推送一批 */
export async function refreshMeetToday() {
  const meet = getMeetObject()
  const res = await meet.refresh() as CloudResult<MeetTodayResult>
  if (!res?.data)
    throw new Error(res?.errMsg || '重新推送失败')
  return res.data
}

/** 记录心动 / 想认识 / 跳过 */
export async function submitMeetAction(profileId: string, type: MeetActionType) {
  const meet = getMeetObject()
  const res = await meet.action({ profileId, type }) as CloudResult<MeetActionResult>
  if (!res?.data)
    throw new Error(res?.errMsg || '操作失败')
  return res.data
}
