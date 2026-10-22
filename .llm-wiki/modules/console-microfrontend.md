---
title: Console 原生 ESM 接入
updated: 2026-10-22
sources:
  - microfrontend/entry.tsx
  - microfrontend/actions.ts
  - components/ApplicationRuntime.tsx
  - components/views/DashboardView.tsx
  - app/api/microfrontend/bootstrap/route.ts
  - app/api/microfrontend/sign-in/route.ts
  - lib/auth-origins.ts
  - lib/microfrontend-http.ts
  - vite.config.ts
---
# Console 原生 ESM 接入

`microfrontend/entry.tsx` 导出 `mount`，返回 `navigate`、`unmount`、`refresh`、`logout` 和顶栏动作桥。Console 负责浏览器 History 与唯一顶栏/侧栏；OpenStock 使用应用内导航，发布后端确认的菜单/session/header，业务数据与权限仍由 Next 后端处理。原有 TradingView iframe 只是第三方图表，不是微前端挂载方式。

## 共享页面与样式

独立站和微前端均引用 `components/views/` 的 Dashboard、Watchlist、Profile、StockDetails、Help/About/Terms/Architecture 视图，以及原搜索、提醒、资产、设置控件。Vite 将 Next navigation/link/image 与 server actions 定向到 `microfrontend/` 适配层；客户端不会导入 Mongo、服务端凭据或 Node 签名逻辑。

`ApplicationRuntime` 提供本地路径、API 前缀、刷新与 portal；`scripts/microfrontend-css-scope.mjs` 将应用变量/reset/选择器包入 `.console-openstock-surface` 的原生 `@scope`。Radix portal 使用拥有独立 scope 的 overlay root，卸载同步清理 React、监听器和 portal。嵌入语言切换不修改宿主 `html.lang`。

## HTTP 与认证边界

Console 网关 `/api/openstock/` 代理到 Next `/api/`；微前端请求前缀为 `/api/openstock/microfrontend`。bootstrap 只返回当前用户菜单和显示身份，匿名只发布首页，不制造管理员页面。私有 page/profile/watchlist/alerts/binance 接口重新读取 session，写接口要求精确同源 Origin/Host。

`authEntryForHost` 只接受配置的独立站与 Console Host，拒绝伪造 forwarded host。两个 Better Auth 实例分别固定 `/api/auth`、`/api/openstock/auth`，用 host-only Secure/HttpOnly Cookie；无父域共享 Cookie。Console 回调在 Next 路由内恢复认证命名空间。两个回调均需在同一独立 authentik client 中严格登记；身份是验签后的 issuer+subject，不按 email 关联。

## 构建与验证

`npm run build:microfrontend` 输出 `openstock-microfrontend.js` 和 `openstock.css`；Console release 工具使用 `CONSOLE_MFE_ASSET_BASE`、`CONSOLE_MFE_OUT_DIR` 将资源固定到版本目录。Host release 安装与应用后端部署彼此独立，不以 Git push 推断生产更新。

`scripts/verify-microfrontend.mjs` 使用纯合成 fixture 验证 desktop/mobile、共享组件、CSS/portal、语言、退出和卸载；`scripts/verify-oidc-entry.mjs` 验证两个公网入口的 PKCE、nonce、Cookie 与无效码拒绝。它们都不证明真实用户 SSO 或 Binance 私人持仓验收。

# See Also

- [认证与数据库](auth-database.md)
- [个人账户与语言](personal-portfolio.md)
- [验证入口](../guides/testing.md)
- [项目权威文档](../../docs/project-context.md)
