---
title: 个人组合账户与国际化
updated: 2026-10-29
sources:
  - app/api/portfolio/route.ts
  - app/api/preferences/route.ts
  - app/api/binance/portfolio/route.ts
  - lib/holdings.ts
  - lib/portfolio.server.ts
  - lib/actions/binance.actions.ts
  - lib/binance.ts
  - lib/binance-credentials.ts
  - database/models/holding.model.ts
  - database/models/market-preference.model.ts
  - database/models/binance-connection.model.ts
  - components/portfolio/PortfolioDashboard.tsx
  - components/portfolio/HoldingEditor.tsx
  - components/portfolio/HoldingsHeatmap.tsx
  - components/MarketPreferencesProvider.tsx
  - components/profile/MarketColorSettings.tsx
  - lib/i18n.ts
  - components/LocaleProvider.tsx
---
# 个人组合账户与国际化

## 手动持仓与统一估值

“我的资产”由独立站和 Console 共用 `PortfolioDashboard`。用户搜索现有美股、沪深 A 股和港股，填写正数股数（支持小数，上限 1e12），新增或编辑同一股票的持仓；symbol 经规范化，userId 与 symbol 组成唯一索引。编辑既有记录只修改股数，移除先显示确认弹窗。记录不包含券商交易、成本或收益推算。

`/api/portfolio` GET 返回当前会话的 `PortfolioSnapshot`，PUT upsert 持仓，DELETE 按 symbol 移除。所有数据库条件使用 session userId；客户端身份、价格和金额不参与授权或估值。写入要求精确同源，响应均 `private, no-store`。Console 使用 `/api/openstock/portfolio` 经原网关代理；另有 `/api/microfrontend/portfolio` 同处理器入口。

`getPortfolioSnapshot` 并行读取手动股票的现有 `getLiveQuotes` 与已绑定 Binance 现货账户。手动金额为股数乘报价，保留实际币种、delayed/stale 标记；美元统一估值用于合计和矩形面积。非美元使用 Frankfurter/ECB USD 基准每日参考汇率，服务器缓存一小时，并显示汇率日期；USDT 按 USD 近似。没有价格或汇率的资产显示缺价并排除面积，不编造零价或等权；Binance 失败保留股票并明确合计未包含币安。页面可见时每分钟、恢复可见和手动操作后刷新；背景失败保留上次成功快照，离开取消请求和计时器。

`layoutHoldings` 按估值排序、递归二分分配矩形，不设置最小面积改变权重。面积表示统一 USD 金额；股票颜色是相对昨收涨跌，币安是滚动 24 小时价格变化，不是持仓盈亏。颜色深浅对应幅度，持平或缺少涨跌数据用灰色。悬浮、点击与键盘聚焦提供资产、金额、占比和涨跌详情；小矩形隐藏挤压文字但保留可访问名称。

## Binance Spot

个人设置调用 `saveBinanceConnection`、`disconnectBinance` 管理单用户连接。输入只经服务器 action 校验，验证前加 AES-256-GCM；32-byte key 来自服务端 `BINANCE_CREDENTIALS_ENCRYPTION_KEY`，userId 同时作为 GCM AAD，防止跨用户搬移密文。Mongo 凭据字段 `select: false`，只有资产请求显式选择 ciphertext/IV/tag。

`/api/binance/portfolio` 和统一持仓查询每次要求 Better Auth session，再以 session userId 查询；响应不缓存。服务端验证 Binance API permissions 要求 enableReading，明确允许只读布尔 false 与已知元数据，其余权限/未知字段拒绝。现货 free/locked 数量通过 public Spot ticker 配对估算 USDT；无交易对资产保留 not priced。原有可用/冻结/合计数量在统一资产表保留。无成交、成本、手续费与转账历史，故不估算盈亏。

公共 Binance ticker 与私人账户调用分离。公共 quote 可加入共享行情缓存，私人余额不缓存且不跨用户共享。统一持仓额外按已存在交易对分批查询 24hr ticker；跨 BTC/ETH/BNB 的涨跌按转换链乘积计算，缺失 ticker 保留估值但涨跌未知，USDT 对 USDT 为零。

## 行情配色与语言

全站自有行情默认红涨绿跌，个人设置可选绿涨红跌。`/api/preferences` 使用当前会话读取和保存独立的 `MarketPreference`，默认 red-up，PUT 只接受两个枚举并要求同源；cookie 只负责首屏初始化，账户数据库是持久来源。`MarketPreferencesProvider` 将 --up/--down 与 soft 变量应用到正文和浮层；初始读取不会覆盖已发起的保存。成功、错误与在线状态使用独立语义变量，不随行情习惯翻转。

Console 正文通过 provider 继承变量，portal 只修改应用专属 overlay root，卸载恢复原样；不改宿主 html。TradingView 仅按供应商支持的颜色字段传参，跨域固定调色板组件仍遵循第三方行为，不声称整张 iframe 已统一。

`LocaleProvider` 将语言保存于 openstock-locale cookie 并刷新 Server Components；根 HTML lang 从 cookie 初始化。字典 `lib/i18n.ts` 提供英文/简体中文，数字、货币、日期、个人偏好、弹窗与受支持的 TradingView locale 根据选择格式化。USDT 等非 ISO 货币用数字加代码显示，避免 Intl 抛异常。外部内容不保证完整翻译。

# See Also

- [认证和数据库](auth-database.md)
- [行情数据](market-data.md)
- [前端设计](../guides/frontend-design.md)
- [Console 接入](console-microfrontend.md)
- [开发配置](../guides/setup.md)
