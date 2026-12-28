<script setup lang="ts">
import type { MeetActionType } from '@/api/meet'
import type { MeetProfile } from '@/types/profile'
import { onShow } from '@dcloudio/uni-app'
import { computed, ref } from 'vue'
import { fetchMeetToday, refreshMeetToday, submitMeetAction } from '@/api/meet'
import { DAILY_MEET_LIMIT, MOCK_MEET_PROFILES } from '@/mock/meet'

const ACTION_RANK: Record<MeetActionType, number> = {
  skip: 1,
  like: 2,
  apply: 3,
}

const queue = ref<MeetProfile[]>([])
const index = ref(0)
const finished = ref(false)
const loading = ref(true)
const usingMock = ref(false)
const loadFailed = ref(false)
const submitting = ref(false)
const total = ref(DAILY_MEET_LIMIT)
const viewed = ref(0)
const canRefresh = ref(false)
const refreshing = ref(false)
const mockOffset = ref(0)
const actionMap = ref<Record<string, MeetActionType>>({})
const dragX = ref(0)
const dragging = ref(false)
const touchStartX = ref(0)
const touchStartY = ref(0)
const swipeLocked = ref(false)

const current = computed(() => queue.value[index.value] || null)
const currentStep = computed(() => viewed.value + index.value)
const progressText = computed(() => `${Math.min(currentStep.value + 1, total.value)}/${total.value}`)
const currentAction = computed(() => {
  const id = current.value?.id
  return id ? actionMap.value[id] : undefined
})
const cardStyle = computed(() => ({
  transform: `translateX(${dragX.value}px) rotate(${dragX.value / 28}deg)`,
  transition: dragging.value ? 'none' : 'transform 0.2s ease',
}))
const hardFacts = computed(() => {
  const item = current.value
  if (!item)
    return []
  return [
    { label: '年龄', value: `${item.age}岁` },
    { label: '身高', value: `${item.height}cm` },
    { label: '职业', value: item.job },
    { label: '婚期意向', value: item.marryPlan },
  ]
})

const LANDSCAPE_COVERS = [
  '/static/meet/landscape-1.jpg',
  '/static/meet/landscape-2.jpg',
  '/static/meet/landscape-3.jpg',
  '/static/meet/landscape-4.jpg',
  '/static/meet/landscape-5.jpg',
  '/static/meet/landscape-6.jpg',
]

function landscapeCover(id: string) {
  const coverIndex = Math.max(Number(id) - 1, 0)
  return LANDSCAPE_COVERS[coverIndex % LANDSCAPE_COVERS.length]
}

function applyMeetResult(result: { list?: MeetProfile[], total?: number, viewed?: number, finished?: boolean, canRefresh?: boolean }) {
  queue.value = result.list || []
  total.value = result.total || DAILY_MEET_LIMIT
  viewed.value = result.viewed || 0
  index.value = 0
  finished.value = Boolean(result.finished) || queue.value.length === 0
  canRefresh.value = Boolean(result.canRefresh)
  actionMap.value = {}
}

function applyMockQueue() {
  usingMock.value = true
  queue.value = MOCK_MEET_PROFILES.slice(mockOffset.value, mockOffset.value + DAILY_MEET_LIMIT)
  total.value = queue.value.length
  viewed.value = 0
  index.value = 0
  finished.value = queue.value.length === 0
  canRefresh.value = mockOffset.value + DAILY_MEET_LIMIT < MOCK_MEET_PROFILES.length
  actionMap.value = {}
}

async function loadToday() {
  loading.value = true
  loadFailed.value = false
  try {
    const result = await fetchMeetToday()
    usingMock.value = false
    applyMeetResult(result)
  }
  catch (error) {
    console.warn('meet.today failed', error)
    if (import.meta.env.DEV) {
      applyMockQueue()
      uni.showToast({ title: '云端暂不可用，已使用本地数据', icon: 'none' })
    }
    else {
      queue.value = []
      finished.value = false
      loadFailed.value = true
      uni.showToast({ title: '今日缘分加载失败', icon: 'none' })
    }
  }
  finally {
    loading.value = false
  }
}

function rememberAction(profileId: string, type: MeetActionType) {
  const prev = actionMap.value[profileId]
  if (!prev || ACTION_RANK[type] >= ACTION_RANK[prev])
    actionMap.value = { ...actionMap.value, [profileId]: type }
}

function goNext() {
  dragX.value = 0
  if (index.value >= queue.value.length - 1) {
    finished.value = true
    return
  }
  index.value += 1
}

function goPrev() {
  dragX.value = 0
  if (index.value <= 0) {
    uni.showToast({ title: '已经是第一位', icon: 'none' })
    return
  }
  index.value -= 1
}

function actionToast(type: MeetActionType, nickname: string) {
  if (type === 'like')
    return `已心动 ${nickname}`
  if (type === 'apply')
    return `已申请认识 ${nickname}`
  return `已看下一位 ${nickname}`
}

async function submitAction(type: MeetActionType, options?: { advance?: boolean, silentSkip?: boolean }) {
  const item = current.value
  if (!item || submitting.value)
    return false

  const prev = actionMap.value[item.id]
  const shouldAdvance = options?.advance !== false

  if (prev && ACTION_RANK[type] <= ACTION_RANK[prev]) {
    if (type === 'skip' && shouldAdvance) {
      goNext()
    }
    else if (type !== 'skip') {
      uni.showToast({
        title: prev === 'apply'
          ? '已经申请认识'
          : '已经心动过了',
        icon: 'none',
      })
    }
    return true
  }

  submitting.value = true
  try {
    if (!usingMock.value)
      await submitMeetAction(item.id, type)
    rememberAction(item.id, type)
    if (!(type === 'skip' && options?.silentSkip)) {
      uni.showToast({
        title: actionToast(type, item.nickname),
        icon: 'none',
      })
    }
    if (shouldAdvance)
      goNext()
    return true
  }
  catch (error) {
    console.warn('meet.action failed', error)
    uni.showToast({ title: '操作失败，请稍后重试', icon: 'none' })
    dragX.value = 0
    return false
  }
  finally {
    submitting.value = false
  }
}

function onLike() {
  submitAction('like')
}

function onApply() {
  submitAction('apply')
}

function onFilter() {
  uni.showToast({ title: '筛选稍后接入', icon: 'none' })
}

function goActivity() {
  uni.switchTab({ url: '/pages/activity/index' })
}

function touchPoint(event: TouchEvent) {
  return event.changedTouches?.[0] || event.touches?.[0]
}

function onTouchStart(event: TouchEvent) {
  if (submitting.value || finished.value)
    return
  const point = touchPoint(event)
  if (!point)
    return
  touchStartX.value = point.clientX
  touchStartY.value = point.clientY
  dragging.value = true
  swipeLocked.value = false
}

function onTouchMove(event: TouchEvent) {
  if (!dragging.value)
    return
  const point = touchPoint(event)
  if (!point)
    return
  const dx = point.clientX - touchStartX.value
  const dy = point.clientY - touchStartY.value
  if (!swipeLocked.value && Math.abs(dy) > Math.abs(dx) && Math.abs(dy) > 12) {
    dragging.value = false
    dragX.value = 0
    return
  }
  if (Math.abs(dx) > 8)
    swipeLocked.value = true
  dragX.value = dx
}

async function onTouchEnd() {
  if (!dragging.value) {
    dragX.value = 0
    return
  }
  dragging.value = false
  const dx = dragX.value
  if (dx <= -70) {
    await submitAction('skip', { silentSkip: true })
    return
  }
  if (dx >= 70) {
    goPrev()
    return
  }
  dragX.value = 0
}

async function onRefresh() {
  if (refreshing.value)
    return

  refreshing.value = true
  try {
    if (usingMock.value) {
      mockOffset.value += DAILY_MEET_LIMIT
      applyMockQueue()
    }
    else {
      const result = await refreshMeetToday()
      applyMeetResult(result)
    }
    uni.showToast({ title: '已重新推送', icon: 'none' })
  }
  catch (error) {
    console.warn('meet.refresh failed', error)
    uni.showToast({ title: '重新推送失败，请稍后重试', icon: 'none' })
  }
  finally {
    refreshing.value = false
  }
}

onShow(() => {
  if (submitting.value)
    return
  if (usingMock.value && queue.value.length)
    return
  loadToday()
})
</script>

<template>
  <view class="page" :class="{ 'page-done': finished }">
    <view class="topbar">
      <view class="topbar-main">
        <text class="eyebrow">上海同城</text>
        <text class="title">今天认真看 {{ total }} 个人</text>
      </view>
      <view class="filter-btn" @click="onFilter">
        <text class="filter-text">筛选</text>
      </view>
    </view>

    <view v-if="loading" class="empty-card">
      <text class="empty-title">正在挑选今日缘分</text>
      <text class="empty-desc">按上海同城资料为你准备 {{ DAILY_MEET_LIMIT }} 位嘉宾</text>
    </view>

    <view v-else-if="!finished && !loadFailed" class="progress-row">
      <view class="dots">
        <view
          v-for="i in total"
          :key="i"
          class="dot"
          :class="{ active: i - 1 === currentStep, done: i - 1 < currentStep }"
        />
      </view>
      <text class="progress-text">{{ progressText }}</text>
    </view>

    <view
      v-if="!loading && current && !finished"
      :key="current.id"
      class="deep-card"
      :style="cardStyle"
      @touchstart="onTouchStart"
      @touchmove="onTouchMove"
      @touchend="onTouchEnd"
      @touchcancel="onTouchEnd"
    >
      <view class="photo" :style="{ background: current.avatarColor }">
        <image class="photo-img" :src="landscapeCover(current.id)" mode="aspectFill" />
        <view class="photo-glow" />
        <view class="photo-foot">
          <text class="photo-name">{{ current.nickname }}</text>
          <text class="photo-meta">{{ current.age }}岁 · {{ current.height }}cm · {{ current.job }}</text>
        </view>
      </view>

      <view class="body">
        <view class="facts">
          <view
            v-for="fact in hardFacts"
            :key="fact.label"
            class="fact"
          >
            <text class="fact-label">{{ fact.label }}</text>
            <text class="fact-value">{{ fact.value }}</text>
          </view>
        </view>

        <view class="tags">
          <text
            v-for="tag in current.tags"
            :key="tag"
            class="tag"
          >
            {{ tag }}
          </text>
        </view>

        <view class="section">
          <text class="section-label">一句话</text>
          <text class="intro">{{ current.intro }}</text>
        </view>

        <view class="section">
          <text class="section-label">关于我</text>
          <text class="about">{{ current.about }}</text>
        </view>

        <view class="reason">
          <text class="reason-label">推荐理由</text>
          <text class="reason-text">{{ current.matchReason }}</text>
        </view>

        <text class="swipe-hint">左滑下一位，右滑回看上一位</text>
      </view>
    </view>

    <view v-else-if="!loading && loadFailed" class="empty-card">
      <text class="empty-title">今日缘分加载失败</text>
      <text class="empty-desc">请检查网络后重试。</text>
      <button class="empty-btn" hover-class="btn-like-hover" @click="loadToday">
        重新加载
      </button>
    </view>

    <view v-else-if="!loading" class="empty-card">
      <view class="empty-icon">
        <text class="empty-icon-text">完</text>
      </view>
      <text class="empty-title">这一批已经看完</text>
      <text class="empty-desc">{{ canRefresh ? '还可以再推送一批同城嘉宾。' : '今天的嘉宾已经看完，明天再来。' }}</text>
      <button
        v-if="canRefresh"
        class="empty-btn"
        hover-class="btn-like-hover"
        :disabled="refreshing"
        @click="onRefresh"
      >
        再推送一批
      </button>
      <button class="empty-btn empty-btn-ghost" hover-class="btn-skip-hover" @click="goActivity">
        去看看本周活动
      </button>
    </view>

    <view v-if="!loading && current && !finished" class="dock">
      <button
        class="btn btn-skip"
        hover-class="btn-skip-hover"
        :disabled="currentAction === 'apply'"
        @click="onLike"
      >
        {{ currentAction === 'like' || currentAction === 'apply' ? '已心动' : '心动' }}
      </button>
      <button
        class="btn btn-like"
        hover-class="btn-like-hover"
        :disabled="currentAction === 'apply'"
        @click="onApply"
      >
        {{ currentAction === 'apply' ? '已想认识' : '想认识' }}
      </button>
    </view>
  </view>
</template>

<style scoped lang="scss">
.page {
  min-height: 100vh;
  padding: 20rpx 28rpx 220rpx;
  box-sizing: border-box;
  background:
    radial-gradient(ellipse 80% 40% at 50% -10%, rgba(255, 107, 0, 0.12), transparent 70%),
    linear-gradient(180deg, #fff8f2 0%, #f7f8fa 28%, #f7f8fa 100%);
}

.page-done {
  padding-bottom: 148rpx;
}

.topbar {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  margin-bottom: 20rpx;
}

.topbar-main {
  flex: 1;
  min-width: 0;
}

.eyebrow {
  display: block;
  font-size: 22rpx;
  color: #ff6b00;
  letter-spacing: 2rpx;
  margin-bottom: 6rpx;
}

.title {
  display: block;
  font-size: 40rpx;
  font-weight: 700;
  color: #111827;
  line-height: 1.2;
}

.filter-btn {
  margin-top: 8rpx;
  margin-left: 16rpx;
  padding: 14rpx 26rpx;
  border-radius: 999rpx;
  background: rgba(255, 255, 255, 0.92);
  border: 1px solid rgba(229, 231, 235, 0.9);
  box-shadow: 0 4rpx 12rpx rgba(17, 24, 39, 0.04);
}

.filter-text {
  font-size: 26rpx;
  color: #4b5563;
  line-height: 1.2;
}

.progress-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 20rpx;
  padding: 0 4rpx;
}

.dots {
  display: flex;
  align-items: center;
  gap: 10rpx;
}

.dot {
  width: 16rpx;
  height: 16rpx;
  border-radius: 999rpx;
  background: #e5e7eb;
  transition: all 0.2s ease;

  &.done {
    background: #fdba74;
  }

  &.active {
    width: 36rpx;
    background: #ff6b00;
  }
}

.progress-text {
  font-size: 24rpx;
  color: #9ca3af;
}

.deep-card {
  overflow: hidden;
  background: #fff;
  border-radius: 32rpx;
  box-shadow:
    0 12rpx 40rpx rgba(255, 107, 0, 0.08),
    0 4rpx 16rpx rgba(17, 24, 39, 0.04);
}

.photo {
  position: relative;
  height: 400rpx;
  overflow: hidden;
}

.photo-img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}

.photo-glow {
  position: absolute;
  inset: 0;
  background: linear-gradient(180deg, transparent 42%, rgba(17, 24, 39, 0.62) 100%);
}

.photo-foot {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 1;
  padding: 28rpx 32rpx;
}

.photo-name {
  display: block;
  font-size: 40rpx;
  font-weight: 700;
  color: #fff;
  margin-bottom: 6rpx;
}

.photo-meta {
  display: block;
  font-size: 26rpx;
  color: rgba(255, 255, 255, 0.88);
}

.body {
  padding: 28rpx 32rpx 16rpx;
}

.reason {
  margin-bottom: 12rpx;
  padding: 20rpx 22rpx;
  border-radius: 20rpx;
  background: #fff7f0;
}

.reason-label {
  display: block;
  font-size: 22rpx;
  color: #ff6b00;
  margin-bottom: 8rpx;
}

.reason-text {
  display: block;
  font-size: 28rpx;
  font-weight: 600;
  color: #111827;
  line-height: 1.45;
}

.tags {
  display: flex;
  flex-wrap: wrap;
  gap: 12rpx;
  margin-bottom: 24rpx;
}

.tag {
  padding: 10rpx 20rpx;
  border-radius: 999rpx;
  background: #fff7f0;
  color: #e85d04;
  font-size: 22rpx;
  line-height: 1.3;
  border: 1px solid rgba(255, 107, 0, 0.12);
}

.facts {
  display: flex;
  flex-wrap: wrap;
  margin-bottom: 20rpx;
  padding: 8rpx 0 4rpx;
  border-radius: 20rpx;
  background: #fafafa;
}

.fact {
  width: 50%;
  box-sizing: border-box;
  padding: 16rpx 20rpx;
}

.fact-label {
  display: block;
  font-size: 22rpx;
  color: #9ca3af;
  margin-bottom: 8rpx;
}

.fact-value {
  display: block;
  font-size: 28rpx;
  color: #111827;
  font-weight: 600;
}

.section {
  margin-bottom: 24rpx;
}

.section-label {
  display: block;
  font-size: 22rpx;
  color: #9ca3af;
  margin-bottom: 10rpx;
}

.intro {
  display: block;
  font-size: 30rpx;
  color: #111827;
  font-weight: 600;
  line-height: 1.45;
}

.about {
  display: block;
  font-size: 26rpx;
  color: #6b7280;
  line-height: 1.7;
}

.swipe-hint {
  display: block;
  padding: 4rpx 0 12rpx;
  text-align: center;
  font-size: 22rpx;
  color: #9ca3af;
}

.dock {
  position: fixed;
  left: 0;
  right: 0;
  z-index: 20;
  display: flex;
  gap: 16rpx;
  padding: 16rpx 28rpx;
  background: rgba(247, 248, 250, 0.96);
  box-shadow: 0 -8rpx 24rpx rgba(17, 24, 39, 0.04);
  bottom: var(--window-bottom, 50px);
}

.btn {
  flex: 1;
  margin: 0;
  height: 88rpx;
  line-height: 88rpx;
  border-radius: 999rpx;
  font-size: 28rpx;
  font-weight: 600;

  &::after {
    border: none;
  }

  &[disabled] {
    opacity: 0.72;
  }
}

.btn-skip {
  background: #fff7f0;
  color: #e85d04;
  border: 1px solid rgba(255, 107, 0, 0.18);
}

.btn-skip-hover {
  background: #ffedd5;
}

.btn-like {
  background: linear-gradient(135deg, #ff8534 0%, #ff6b00 55%, #e85d04 100%);
  color: #fff;
  box-shadow: 0 10rpx 24rpx rgba(255, 107, 0, 0.28);
}

.btn-like-hover {
  opacity: 0.92;
}

.empty-card {
  margin-top: 48rpx;
  padding: 72rpx 40rpx;
  background: #fff;
  border-radius: 32rpx;
  text-align: center;
  box-shadow: 0 12rpx 40rpx rgba(255, 107, 0, 0.06);
}

.empty-icon {
  width: 96rpx;
  height: 96rpx;
  margin: 0 auto 24rpx;
  border-radius: 50%;
  background: #fff7f0;
  display: flex;
  align-items: center;
  justify-content: center;
}

.empty-icon-text {
  font-size: 36rpx;
  font-weight: 700;
  color: #ff6b00;
}

.empty-title {
  display: block;
  font-size: 32rpx;
  font-weight: 600;
  color: #111827;
  margin-bottom: 12rpx;
}

.empty-desc {
  display: block;
  font-size: 26rpx;
  color: #9ca3af;
  line-height: 1.6;
  margin-bottom: 32rpx;
}

.empty-btn {
  margin: 0 auto 16rpx;
  width: 360rpx;
  height: 80rpx;
  line-height: 80rpx;
  border-radius: 999rpx;
  background: linear-gradient(135deg, #ff8534 0%, #ff6b00 55%, #e85d04 100%);
  color: #fff;
  font-size: 28rpx;
  font-weight: 600;

  &::after {
    border: none;
  }
}

.empty-btn-ghost {
  background: #f3f4f6;
  color: #4b5563;
}
</style>
