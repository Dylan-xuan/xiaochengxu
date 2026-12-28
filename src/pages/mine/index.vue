<script setup lang="ts">
import { storeToRefs } from 'pinia'
import { useUserStore } from '@/stores/user'

const userStore = useUserStore()
const { userInfo, isLogin } = storeToRefs(userStore)

const menus = [
  { title: '完善资料', desc: '户籍 / 房产 / 区域等上海字段' },
  { title: '择偶标准', desc: '设置你的硬筛选条件' },
  { title: '认证中心', desc: '真人 / 学历认证状态' },
  { title: '我的喜欢', desc: '喜欢我的 · 我喜欢的 · 互相喜欢' },
]

function handleLogin() {
  uni.navigateTo({ url: '/pages/login/index' })
}

async function handleLogout() {
  await userStore.logout()
  uni.showToast({ title: '已退出', icon: 'none' })
}

function onMenuTap(title: string) {
  uni.showToast({ title: `${title} 稍后接入`, icon: 'none' })
}
</script>

<template>
  <view class="page">
    <view class="profile">
      <image
        class="avatar"
        :src="userInfo?.avatar || '/static/logo.svg'"
        mode="aspectFill"
      />
      <view class="meta">
        <text class="name">{{ isLogin ? (userInfo?.nickname || '已登录') : '未登录' }}</text>
        <text class="sub">{{ isLogin ? '完善资料提升匹配质量' : '登录后同步个人数据' }}</text>
      </view>
    </view>

    <view class="menu-list">
      <view
        v-for="item in menus"
        :key="item.title"
        class="menu-item"
        @click="onMenuTap(item.title)"
      >
        <view class="menu-text">
          <text class="menu-title">{{ item.title }}</text>
          <text class="menu-desc">{{ item.desc }}</text>
        </view>
        <text class="arrow">›</text>
      </view>
    </view>

    <view class="actions">
      <button v-if="!isLogin" class="btn" type="primary" @click="handleLogin">
        登录
      </button>
      <button v-else class="btn btn-plain" @click="handleLogout">
        退出登录
      </button>
    </view>
  </view>
</template>

<style scoped lang="scss">
.page {
  min-height: 100vh;
  padding: 40rpx 32rpx 120rpx;
  box-sizing: border-box;
  background: #f7f8fa;
}

.profile {
  display: flex;
  align-items: center;
  padding: 36rpx 28rpx;
  background: #fff;
  border-radius: 20rpx;
}

.avatar {
  width: 120rpx;
  height: 120rpx;
  border-radius: 50%;
  background: #fff7f0;
  margin-right: 24rpx;
}

.meta {
  display: flex;
  flex-direction: column;
}

.name {
  font-size: 34rpx;
  font-weight: 600;
  color: #111827;
  margin-bottom: 8rpx;
}

.sub {
  font-size: 24rpx;
  color: #6b7280;
}

.menu-list {
  margin-top: 24rpx;
  background: #fff;
  border-radius: 20rpx;
  overflow: hidden;
}

.menu-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 28rpx;
  border-bottom: 1px solid #f3f4f6;

  &:last-child {
    border-bottom: none;
  }
}

.menu-text {
  display: flex;
  flex-direction: column;
}

.menu-title {
  font-size: 30rpx;
  color: #111827;
  margin-bottom: 6rpx;
}

.menu-desc {
  font-size: 24rpx;
  color: #9ca3af;
}

.arrow {
  font-size: 36rpx;
  color: #d1d5db;
  line-height: 1;
}

.actions {
  margin-top: 40rpx;
}

.btn {
  background: #ff6b00;
  color: #fff;
  border-radius: 999rpx;
}

.btn-plain {
  background: #fff;
  color: #374151;
  border: 1px solid #e5e7eb;
}
</style>
