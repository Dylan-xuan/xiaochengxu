<script setup lang="ts">
import { computed, ref } from 'vue'
import { ACTIVITY_FILTERS, MOCK_ACTIVITIES } from '@/mock/activity'
import type { ActivityCategory, ActivityItem } from '@/types/activity'

const activeFilter = ref<ActivityCategory>('all')

const list = computed(() => {
  if (activeFilter.value === 'all')
    return MOCK_ACTIVITIES
  return MOCK_ACTIVITIES.filter(item => item.category === activeFilter.value)
})

function selectFilter(key: ActivityCategory) {
  activeFilter.value = key
}

function onSignup(item: ActivityItem) {
  if (item.remainSeats <= 0) {
    uni.showToast({ title: '名额已满', icon: 'none' })
    return
  }
  uni.showToast({ title: `已报名：${item.title}`, icon: 'none' })
}
</script>

<template>
  <view class="page">
    <view class="hero">
      <text class="title">活动</text>
      <text class="desc">周末同城局 · 轻社交破冰</text>
    </view>

    <scroll-view class="filters" scroll-x :show-scrollbar="false">
      <view class="filters-inner">
        <view
          v-for="item in ACTIVITY_FILTERS"
          :key="item.key"
          class="chip"
          :class="{ active: activeFilter === item.key }"
          @click="selectFilter(item.key)"
        >
          <text class="chip-text">{{ item.label }}</text>
        </view>
      </view>
    </scroll-view>

    <view v-if="list.length" class="list">
      <view
        v-for="item in list"
        :key="item.id"
        class="card"
      >
        <view class="cover" :style="{ background: item.coverColor }">
          <text class="cover-label">{{ item.coverLabel }}</text>
          <text class="cover-district">{{ item.district }}</text>
        </view>

        <view class="body">
          <text class="card-title">{{ item.title }}</text>
          <view class="meta">
            <text class="meta-item">{{ item.district }}</text>
            <text class="dot">·</text>
            <text class="meta-item">{{ item.timeText }}</text>
            <text class="dot">·</text>
            <text class="meta-item">余 {{ item.remainSeats }}/{{ item.totalSeats }}</text>
          </view>
          <view class="footer">
            <text class="fee">{{ item.feeText }}</text>
            <button
              class="signup"
              :class="{ disabled: item.remainSeats <= 0 }"
              size="mini"
              @click.stop="onSignup(item)"
            >
              {{ item.remainSeats > 0 ? '报名' : '已满' }}
            </button>
          </view>
        </view>
      </view>
    </view>

    <view v-else class="empty">
      <text class="empty-text">该分类暂无活动</text>
    </view>
  </view>
</template>

<style scoped lang="scss">
.page {
  min-height: 100vh;
  padding: 24rpx 32rpx 140rpx;
  box-sizing: border-box;
  background: #f7f8fa;
}

.hero {
  margin-bottom: 20rpx;
}

.title {
  display: block;
  font-size: 40rpx;
  font-weight: 600;
  color: #111827;
  margin-bottom: 8rpx;
}

.desc {
  font-size: 26rpx;
  color: #6b7280;
}

.filters {
  width: 100%;
  margin-bottom: 24rpx;
  white-space: nowrap;
}

.filters-inner {
  display: inline-flex;
  gap: 16rpx;
  padding-right: 8rpx;
}

.chip {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 12rpx 28rpx;
  border-radius: 999rpx;
  background: #fff;
  border: 1px solid #e5e7eb;

  &.active {
    background: #ff6b00;
    border-color: #ff6b00;

    .chip-text {
      color: #fff;
    }
  }
}

.chip-text {
  font-size: 26rpx;
  color: #4b5563;
  line-height: 1.2;
}

.list {
  display: flex;
  flex-direction: column;
  gap: 24rpx;
}

.card {
  overflow: hidden;
  background: #fff;
  border-radius: 24rpx;
  box-shadow: 0 8rpx 24rpx rgba(17, 24, 39, 0.04);
}

.cover {
  position: relative;
  height: 280rpx;
  padding: 28rpx;
  box-sizing: border-box;
}

.cover-label {
  font-size: 22rpx;
  letter-spacing: 2rpx;
  color: rgba(255, 255, 255, 0.9);
}

.cover-district {
  position: absolute;
  right: 24rpx;
  bottom: 24rpx;
  padding: 8rpx 18rpx;
  border-radius: 999rpx;
  background: rgba(0, 0, 0, 0.28);
  color: #fff;
  font-size: 22rpx;
}

.body {
  padding: 28rpx;
}

.card-title {
  display: block;
  font-size: 32rpx;
  font-weight: 600;
  color: #111827;
  margin-bottom: 12rpx;
}

.meta {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  margin-bottom: 24rpx;
}

.meta-item,
.dot {
  font-size: 24rpx;
  color: #6b7280;
}

.dot {
  margin: 0 8rpx;
}

.footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.fee {
  font-size: 30rpx;
  font-weight: 600;
  color: #ff6b00;
}

.signup {
  margin: 0;
  padding: 0 32rpx;
  height: 56rpx;
  line-height: 56rpx;
  border-radius: 999rpx;
  background: #ff6b00;
  color: #fff;
  font-size: 24rpx;

  &::after {
    border: none;
  }

  &.disabled {
    background: #d1d5db;
    color: #fff;
  }
}

.empty {
  margin-top: 80rpx;
  text-align: center;
}

.empty-text {
  font-size: 28rpx;
  color: #9ca3af;
}
</style>
