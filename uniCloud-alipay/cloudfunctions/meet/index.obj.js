'use strict'

const { SEED_PROFILES } = require('./seed')

const DAILY_LIMIT = 10
const ACTION_TYPES = ['like', 'skip', 'apply']
const ACTION_RANK = { skip: 1, like: 2, apply: 3 }
const ACTION_QUERY_LIMIT = 200

function shanghaiDate() {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Shanghai',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date())
}

function fail(errCode, errMsg) {
  return { errCode, errMsg }
}

function toProfile(doc) {
  return {
    id: String(doc._id),
    nickname: doc.nickname,
    age: doc.age,
    height: doc.height,
    avatarColor: doc.avatarColor,
    tags: Array.isArray(doc.tags) ? doc.tags : [],
    intro: doc.intro || '',
    job: doc.job || '',
    marryPlan: doc.marryPlan || '',
    about: doc.about || '',
    matchReason: doc.matchReason || '资料比较接近，适合先认真看看',
  }
}

function resolveViewerId(clientInfo) {
  const info = clientInfo || {}
  if (info.deviceId)
    return `device:${info.deviceId}`
  if (info.clientIP)
    return `ip:${info.clientIP}`
  return 'guest'
}

async function ensureProfiles(db) {
  for (const item of SEED_PROFILES) {
    const res = await db.collection('meet_profiles').doc(item._id).get()
    const doc = Array.isArray(res.data) ? res.data[0] : res.data
    if (!doc) {
      await db.collection('meet_profiles').add(item)
      continue
    }
    // 仅把历史中文展示名迁移成英文名，避免覆盖后续人工改名
    if (doc.nickname !== item.nickname && /[\u4e00-\u9fff]/.test(doc.nickname || '')) {
      await db.collection('meet_profiles').doc(item._id).update({
        nickname: item.nickname,
      })
    }
  }
}

async function listProfileIds(db, where, limit) {
  const res = await db.collection('meet_actions')
    .where(where)
    .field({ profileId: true })
    .limit(limit)
    .get()
  return (res.data || []).map(item => String(item.profileId))
}

async function loadProfiles(db, ids) {
  if (!ids.length)
    return []

  const res = await db.collection('meet_profiles')
    .where({
      _id: db.command.in(ids),
      status: 'active',
    })
    .get()

  const map = {}
  for (const item of res.data || [])
    map[String(item._id)] = item

  return ids.map(id => map[id]).filter(Boolean).map(toProfile)
}

async function pickProfileIds(db, excludeIds, limit) {
  const res = await db.collection('meet_profiles')
    .where({ status: 'active' })
    .orderBy('sort', 'asc')
    .limit(50)
    .get()

  return (res.data || [])
    .map(item => String(item._id))
    .filter(id => !excludeIds.includes(id))
    .slice(0, limit)
}

async function clearTodayActions(db, viewerId, todayDate) {
  await db.collection('meet_actions').where({
    viewerId,
    date: todayDate,
  }).remove()
}

async function resetTodayDaily(db, daily, viewerId, todayDate) {
  await clearTodayActions(db, viewerId, todayDate)
  const pastActedIds = await listProfileIds(db, {
    viewerId,
    date: db.command.neq(todayDate),
  }, ACTION_QUERY_LIMIT)
  const profileIds = await pickProfileIds(db, pastActedIds, DAILY_LIMIT)
  await db.collection('meet_daily').doc(daily._id).update({
    profileIds,
    quota: DAILY_LIMIT,
    resetAt: Date.now(),
  })
  return { ...daily, profileIds, quota: DAILY_LIMIT }
}

async function getOrCreateDaily(db, viewerId, todayDate) {
  const dailyCol = db.collection('meet_daily')
  const existed = await dailyCol.where({
    viewerId,
    date: todayDate,
  }).limit(1).get()

  if (existed.data && existed.data[0]) {
    const daily = existed.data[0]
    const assignedCount = (daily.profileIds || []).length
    // 旧数据每天只有 3 人，打开首页时重置成新的 10 人额度
    if (assignedCount > 0 && assignedCount < DAILY_LIMIT)
      return resetTodayDaily(db, daily, viewerId, todayDate)
    return daily
  }

  const pastActedIds = await listProfileIds(db, {
    viewerId,
    date: db.command.neq(todayDate),
  }, ACTION_QUERY_LIMIT)
  const profileIds = await pickProfileIds(db, pastActedIds, DAILY_LIMIT)
  const doc = {
    viewerId,
    date: todayDate,
    profileIds,
    quota: DAILY_LIMIT,
    createdAt: Date.now(),
  }
  const addRes = await dailyCol.add(doc)
  return { ...doc, _id: addRes.id }
}

async function buildTodayResult(db, viewerId, todayDate) {
  const daily = await getOrCreateDaily(db, viewerId, todayDate)
  const assignedIds = (daily.profileIds || []).map(id => String(id))
  const todayActedIds = await listProfileIds(db, {
    viewerId,
    date: todayDate,
  }, ACTION_QUERY_LIMIT)
  const remainIds = assignedIds.filter(id => !todayActedIds.includes(id))
  const list = await loadProfiles(db, remainIds)
  const viewed = assignedIds.length - remainIds.length
  const actedIds = await listProfileIds(db, { viewerId }, ACTION_QUERY_LIMIT)
  const nextIds = await pickProfileIds(db, actedIds.concat(assignedIds), DAILY_LIMIT)

  return {
    errCode: 0,
    errMsg: 'ok',
    data: {
      date: todayDate,
      total: assignedIds.length,
      viewed,
      finished: remainIds.length === 0,
      canRefresh: remainIds.length === 0 && nextIds.length > 0,
      list,
    },
  }
}

module.exports = {
  _before() {
    this.db = uniCloud.database()
    this.viewerId = resolveViewerId(this.getClientInfo())
    this.todayDate = shanghaiDate()
  },

  /**
   * 拉取今日缘分：同一设备当天先推 10 人，已操作过的人不再重复出现
   */
  async today() {
    await ensureProfiles(this.db)
    return buildTodayResult(this.db, this.viewerId, this.todayDate)
  },

  /**
   * 今日看完后再推送一批，最多 10 人
   */
  async refresh() {
    await ensureProfiles(this.db)

    const daily = await getOrCreateDaily(this.db, this.viewerId, this.todayDate)
    const assignedIds = (daily.profileIds || []).map(id => String(id))
    const todayActedIds = await listProfileIds(this.db, {
      viewerId: this.viewerId,
      date: this.todayDate,
    }, ACTION_QUERY_LIMIT)
    const remainIds = assignedIds.filter(id => !todayActedIds.includes(id))
    if (remainIds.length)
      return fail('MEET_NOT_FINISHED', '请先看完当前推荐')

    const actedIds = await listProfileIds(this.db, { viewerId: this.viewerId }, ACTION_QUERY_LIMIT)
    const nextIds = await pickProfileIds(this.db, actedIds.concat(assignedIds), DAILY_LIMIT)
    if (!nextIds.length)
      return fail('MEET_NO_MORE', '暂时没有更多嘉宾')

    await this.db.collection('meet_daily').doc(daily._id).update({
      profileIds: assignedIds.concat(nextIds),
    })

    return buildTodayResult(this.db, this.viewerId, this.todayDate)
  },

  /**
   * 记录心动 / 想认识 / 跳过。回看时允许把意向升级：跳过 < 心动 < 想认识
   * @param {{ profileId: string, type: 'like' | 'skip' | 'apply' }} payload
   */
  async action(payload = {}) {
    const profileId = String(payload.profileId || '').trim()
    const type = String(payload.type || '').trim()

    if (!profileId)
      return fail('MEET_INVALID_PROFILE', '缺少嘉宾编号')
    if (!ACTION_TYPES.includes(type))
      return fail('MEET_INVALID_ACTION', '操作类型只能是 like、apply 或 skip')

    await ensureProfiles(this.db)

    const profileRes = await this.db.collection('meet_profiles').doc(profileId).get()
    const profile = Array.isArray(profileRes.data) ? profileRes.data[0] : profileRes.data
    if (!profile || profile.status !== 'active')
      return fail('MEET_PROFILE_NOT_FOUND', '这位嘉宾已下架')

    const daily = await getOrCreateDaily(this.db, this.viewerId, this.todayDate)
    const assignedIds = (daily.profileIds || []).map(id => String(id))
    if (!assignedIds.includes(profileId))
      return fail('MEET_NOT_IN_TODAY', '这位嘉宾不在今日推荐里')

    const existed = await this.db.collection('meet_actions').where({
      viewerId: this.viewerId,
      profileId,
      date: this.todayDate,
    }).limit(1).get()

    const existedDoc = existed.data && existed.data[0]
    if (!existedDoc) {
      await this.db.collection('meet_actions').add({
        viewerId: this.viewerId,
        profileId,
        type,
        date: this.todayDate,
        createdAt: Date.now(),
      })
    }
    else if ((ACTION_RANK[type] || 0) > (ACTION_RANK[existedDoc.type] || 0)) {
      await this.db.collection('meet_actions').doc(existedDoc._id).update({
        type,
      })
    }

    const todayActedIds = await listProfileIds(this.db, {
      viewerId: this.viewerId,
      date: this.todayDate,
    }, ACTION_QUERY_LIMIT)
    const remainCount = assignedIds.filter(id => !todayActedIds.includes(id)).length

    return {
      errCode: 0,
      errMsg: 'ok',
      data: {
        profileId,
        type,
        remainCount,
        finished: remainCount === 0,
      },
    }
  },
}
