<script setup lang="ts">
import { onShow } from '@dcloudio/uni-app'
import { computed, ref } from 'vue'
import { useUserStore } from '@/stores/user'

const userStore = useUserStore()
const agreed = ref(false)
const submitting = ref(false)
const isH5 = uni.getSystemInfoSync().uniPlatform === 'web'
const loginButtonText = computed(() => isH5 ? '预览登录' : '微信一键登录')

onShow(() => {
  if (userStore.isLogin)
    leaveLoginPage()
})

function toggleAgree() {
  agreed.value = !agreed.value
}

function leaveLoginPage() {
  const pages = getCurrentPages()
  if (pages.length > 1) {
    uni.navigateBack()
    return
  }
  uni.switchTab({ url: '/pages/mine/index' })
}

async function handleLogin() {
  if (!agreed.value) {
    uni.showToast({ title: '请先同意用户协议', icon: 'none' })
    return
  }
  if (submitting.value)
    return

  submitting.value = true
  try {
    if (isH5) {
      userStore.loginPreview()
    }
    else {
      await userStore.loginWithWeixin()
    }
    uni.showToast({ title: '登录成功', icon: 'success' })
    setTimeout(() => {
      leaveLoginPage()
    }, 300)
  }
  catch (error) {
    console.warn('login failed', error)
    const message = error instanceof Error ? error.message : ''
    uni.showToast({
      title: isH5 ? '预览登录失败' : (message || '微信登录暂不可用'),
      icon: 'none',
    })
  }
  finally {
    submitting.value = false
  }
}
</script>

<template>
  <view class="page">
    <view class="brand">
      <view class="logo">
        <text class="logo-text">缘</text>
      </view>
      <text class="name">上海姻缘</text>
      <text class="desc">登录后同步今日缘分、喜欢和活动报名</text>
    </view>

    <view class="panel">
      <button
        class="login-btn"
        hover-class="login-btn-hover"
        :disabled="submitting"
        @click="handleLogin"
      >
        {{ loginButtonText }}
      </button>
      <text v-if="isH5" class="hint">当前是浏览器预览，先用预览登录。微信登录需在小程序里使用。</text>
      <text v-else class="hint">将使用微信身份登录，不会获取你的微信好友。</text>

      <view class="agree" @click="toggleAgree">
        <view class="checkbox" :class="{ checked: agreed }">
          <text v-if="agreed" class="checkbox-mark">✓</text>
        </view>
        <text class="agree-text">我已阅读并同意《用户协议》和《隐私政策》</text>
      </view>
    </view>
  </view>
</template>

<style scoped lang="scss">
.page {
  min-height: 100vh;
  padding: 120rpx 48rpx 80rpx;
  box-sizing: border-box;
  background:
    radial-gradient(ellipse 80% 40% at 50% -10%, rgba(255, 107, 0, 0.14), transparent 70%),
    linear-gradient(180deg, #fff8f2 0%, #f7f8fa 36%, #f7f8fa 100%);
}

.brand {
  display: flex;
  flex-direction: column;
  align-items: center;
  margin-bottom: 72rpx;
}

.logo {
  width: 128rpx;
  height: 128rpx;
  margin-bottom: 28rpx;
  border-radius: 36rpx;
  background: linear-gradient(135deg, #ff8534 0%, #ff6b00 55%, #e85d04 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 16rpx 32rpx rgba(255, 107, 0, 0.22);
}

.logo-text {
  font-size: 56rpx;
  font-weight: 700;
  color: #fff;
}

.name {
  font-size: 44rpx;
  font-weight: 700;
  color: #111827;
  margin-bottom: 12rpx;
}

.desc {
  font-size: 26rpx;
  color: #6b7280;
}

.panel {
  padding: 40rpx 32rpx 36rpx;
  background: #fff;
  border-radius: 28rpx;
  box-shadow: 0 12rpx 40rpx rgba(17, 24, 39, 0.04);
}

.login-btn {
  margin: 0;
  height: 88rpx;
  line-height: 88rpx;
  border-radius: 999rpx;
  background: linear-gradient(135deg, #ff8534 0%, #ff6b00 55%, #e85d04 100%);
  color: #fff;
  font-size: 30rpx;
  font-weight: 600;

  &::after {
    border: none;
  }
}

.login-btn-hover {
  opacity: 0.92;
}

.hint {
  display: block;
  margin-top: 20rpx;
  font-size: 22rpx;
  color: #9ca3af;
  line-height: 1.6;
  text-align: center;
}

.agree {
  display: flex;
  align-items: flex-start;
  margin-top: 36rpx;
}

.checkbox {
  width: 32rpx;
  height: 32rpx;
  margin-top: 4rpx;
  margin-right: 12rpx;
  border-radius: 8rpx;
  border: 1px solid #d1d5db;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;

  &.checked {
    background: #ff6b00;
    border-color: #ff6b00;
  }
}

.checkbox-mark {
  font-size: 20rpx;
  color: #fff;
  line-height: 1;
}

.agree-text {
  flex: 1;
  font-size: 22rpx;
  color: #6b7280;
  line-height: 1.6;
}
</style>
