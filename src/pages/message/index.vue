<script setup lang="ts">
</script>

<template>
  <view class="page">
    <view class="hero">
      <text class="title">消息</text>
      <text class="desc">互相喜欢后在这里沟通</text>
    </view>
    <view class="placeholder">
      <text class="placeholder-text">暂无会话</text>
    </view>
  </view>
</template>

<style scoped lang="scss">
.page {
  min-height: 100vh;
  padding: 32rpx;
  box-sizing: border-box;
  background: #f7f8fa;
}

.hero {
  margin-bottom: 24rpx;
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

.placeholder {
  margin-top: 24rpx;
  padding: 80rpx 32rpx;
  background: #fff;
  border-radius: 20rpx;
  text-align: center;
}

.placeholder-text {
  font-size: 28rpx;
  color: #9ca3af;
}
</style>
