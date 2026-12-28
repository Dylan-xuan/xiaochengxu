# 我的小程序（uni-app）

基于 **uni-app + Vue3 + Vite + TypeScript** 的微信小程序基础框架。

## 技术栈

- uni-app（Vue3）
- Vite
- TypeScript
- Pinia
- Sass
- ESLint（uni-helper）

## 目录结构

```text
src/
  api/            # 接口定义
  components/     # 公共组件
  composables/    # 组合式函数
  config/         # 全局配置
  pages/          # 页面
    meet/         # 遇见（推荐/筛选）
    activity/     # 活动（同城局）
    message/      # 消息
    mine/         # 我的
  static/         # 静态资源
  stores/         # Pinia 仓库
  styles/         # 全局样式
  types/          # TS 类型
  utils/          # 工具（请求、缓存等）
  App.vue
  main.ts
  manifest.json
  pages.json
```

## 快速开始

```bash
# 安装依赖
pnpm install

# 微信小程序开发（默认）
pnpm dev

# 或显式指定平台
pnpm dev --platform mp-weixin
pnpm dev --platform h5

# 生产构建
pnpm build
```

微信开发者工具导入目录：`dist/dev/mp-weixin`（开发）或 `dist/build/mp-weixin`（正式包）。

## 必改配置

1. `src/manifest.json` → `mp-weixin.appid` 填入你的小程序 AppID  
2. `.env.development` / `.env.production` → `VITE_BASE_URL` 改成真实接口地址  
3. `src/utils/request.ts` → 按后端约定调整成功码、token 字段等  

## 常用脚本

| 命令 | 说明 |
| --- | --- |
| `pnpm dev` | 开发编译（默认微信小程序） |
| `pnpm build` | 生产构建 |
| `pnpm type-check` | TypeScript 检查 |
| `pnpm lint` | ESLint 检查 |
