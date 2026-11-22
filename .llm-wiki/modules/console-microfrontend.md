---
title: Console 原生 ESM 接入
updated: 2026-11-22
sources:
  - microfrontend/entry.tsx
  - microfrontend/actions.ts
  - microfrontend/navigation-presentation.tsx
  - lib/navigation.ts
  - components/ApplicationRuntime.tsx
  - components/views/DashboardView.tsx
  - components/motion/PageTransition.tsx
  - app/api/microfrontend/bootstrap/route.ts
  - app/api/microfrontend/sign-in/route.ts
  - lib/auth-origins.ts
  - lib/microfrontend-http.ts
  - vite.config.ts
---
# Console 原生 ESM 接入

`microfrontend/entry.tsx` 导出 `mount`，返回 `navigate`、`unmount`、`logout` 和 `dispatchTopbarAction` 顶栏动作桥。Console 负责浏览器 History 与唯一顶栏/侧栏；OpenStock 使用应用内导航，发布后端确认的菜单/session/header，业务数据与权限仍由 Next 后端处理。原有 TradingView iframe 只是第三方图表，不是微前端挂载方式。

## 共享页面与样式

独立站和微前端均引用 `components/views/` 的 Dashboard、Watchlist、Profile、Portfolio、StockDetails、Help/About/Terms/Architecture 视图，以及原搜索、提醒、资产、设置控件。Vite 将 Next navigation/link/image 与 server actions 定向到 `microfrontend/` 适配层；客户端不会导入 Mongo、服务端凭据或 Node 签名逻辑。

`ApplicationRuntime` 提供本地路径、API 前缀、刷新与 portal；`scripts/microfrontend-css-scope.mjs` 将应用变量/reset/选择器包入 `.console-openstock-surface` 的原生 `@scope`。Radix portal 使用拥有独立 scope 的 overlay root，卸载同步清理 React、监听器和 portal。嵌入语言切换不修改宿主 `html.lang`。`WorkspaceActions` 的资源、语言和账户/退出通过 `.openstock-topbar-actions` 挂入宿主提供的 topbarTarget，并建立独立 scope；其 DropdownMenu 使用同一 overlay root。提供 target 时不再发布重复的 locale 顶栏按钮，未提供时保留 locale 动作桥。退出仍发出原 console-session-action，由宿主调用实例 logout；不修改宿主玻璃与其他项目控件。

正文使用与独立站共用的 `PageTransition`，Data 等待标记只门控子应用正文，宿主顶栏/侧栏保持可见。圆角行情表、分组/时间滑块、SF图形与独立站共用源码；应用顶栏和portal也使用同一图形注册表。市场、语言、字体、第三方模块加载与卸载边界及本地图形发布限制见 [前端合同](../guides/frontend-design.md)。

揭示动画的 WAAPI 填充终帧必须保留到 React 提交 `ready` 并移除遮罩；提交后的 layout effect 才取消动画并发送 `openstock-page-ready`。正常和减少动态路径都遵守这一次提交边界，快速离开仍走卸载取消。原等待标记、遮罩与入场节拍未改。 独立站回归用「关于 → 帮助」同文档导航，并在正常和减少动态模式下检查事件发生时罩层已卸载、动画未被提前取消。

## 菜单发布

`workspaceNavigation` 在bootstrap与独立站共享递归菜单；`navigation-presentation.tsx` 本地化每层文字，主要功能及资产三子页图形发布SF SVG，已内嵌股票Logo以iconImage发布。股票子项只发布单行公司名；旧记录仅存代码时优先解析已知公司名称，不另加代码或第二行。Console只接受至多32768字符、严格PNG base64的数据URL，拒绝外部URL/SVG数据；图形进入导航快照且不改变授权。Host仅对OpenStock保留已发布的总览名称，并对自选股保留独立展开箭头：从其他页点击父项进入列表并展开，已在列表时再次点击父项收起/展开；其他项目的首页/分类行为不变。

导航描述支持`group:true`静态分组；管理员分组仅由服务端有效声明发布，Host沿已有group合同呈现无展开动作的标题，并为系统设置叶子接入Gearshape真实默认/Fill配对。页面归属及权限见[数据源配置](data-source-settings.md)，触发器与账户身份显示合同见[前端设计](../guides/frontend-design.md)。

## HTTP 与认证边界

Console 网关 `/api/openstock/` 代理到 Next `/api/`；微前端请求前缀为 `/api/openstock/microfrontend`。bootstrap 只返回当前用户菜单和显示身份，匿名只发布首页，不制造管理员页面。私有 page/profile/watchlist/alerts/binance/portfolio/preferences 接口重新读取 session，写接口要求精确同源 Origin/Host。

`authEntryForHost` 只接受配置的独立站与 Console Host，拒绝伪造 forwarded host。两个 Better Auth 实例分别固定 `/api/auth`、`/api/openstock/auth`，用 host-only Secure/HttpOnly Cookie；无父域共享 Cookie。Console 回调在 Next 路由内恢复认证命名空间。两个回调均需在同一独立 authentik client 中严格登记；身份是验签后的 issuer+subject，不按 email 关联。

持仓与配色请求复用 `ApplicationRuntime.apiPrefix` 的 `/api/openstock/portfolio` 与 `/api/openstock/preferences`，在现有网关映射至独立站同源处理器；不引入客户端身份授权。MarketPreferencesProvider只设置应用正文与专属portal的行情变量，保存账户偏好不会改宿主html的变量或语言，卸载恢复portal原属性。

## 构建与验证

`npm run build:microfrontend` 输出 `openstock-microfrontend.js`、`openstock.css` 和自托管 `fonts/`；发布需保留字体路径及许可；Console release 工具使用 `CONSOLE_MFE_ASSET_BASE`、`CONSOLE_MFE_OUT_DIR` 将资源固定到版本目录。Host release 安装与应用后端部署彼此独立，不以 Git push 推断生产更新。

`scripts/verify-microfrontend.mjs` 使用纯合成 fixture 验证 desktop/mobile、共享组件、CSS/portal、语言、退出和卸载；`scripts/verify-oidc-entry.mjs` 验证两个公网入口的 PKCE、nonce、Cookie 与无效码拒绝。它们都不证明真实用户 SSO 或 Binance 私人持仓验收。

# See Also

- [认证与数据库](auth-database.md)
- [个人账户与语言](personal-portfolio.md)
- [前端设计](../guides/frontend-design.md)
- [验证入口](../guides/testing.md)
- [项目权威文档](../../docs/project-context.md)
