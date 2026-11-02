---
title: 个人组合账户与国际化
updated: 2026-11-02
sources:
  - app/api/portfolio/route.ts
  - app/api/preferences/route.ts
  - app/api/binance/portfolio/route.ts
  - lib/holdings.ts
  - lib/asset-identity.ts
  - components/CompanyLogo.tsx
  - lib/currency.ts
  - lib/exchange-rates.server.ts
  - app/api/exchange-rates/route.ts
  - components/Money.tsx
  - components/profile/CurrencySettings.tsx
  - lib/portfolio.server.ts
  - lib/actions/binance.actions.ts
  - lib/binance.ts
  - lib/binance-accounts.ts
  - lib/binance-portfolio-types.ts
  - components/portfolio/BinanceAccountDetails.tsx
  - lib/binance-credentials.ts
  - database/models/holding.model.ts
  - database/models/market-preference.model.ts
  - database/models/binance-connection.model.ts
  - components/portfolio/PortfolioDashboard.tsx
  - components/portfolio/PortfolioAssetCard.tsx
  - components/views/PortfolioView.tsx
  - components/portfolio/HoldingEditor.tsx
  - components/portfolio/HoldingsHeatmap.tsx
  - components/MarketPreferencesProvider.tsx
  - components/profile/MarketColorSettings.tsx
  - lib/i18n.ts
  - components/LocaleProvider.tsx
---
# 个人组合账户与国际化

## 资产分区与个人设置

`lib/portfolio-navigation.ts` 统一三个独立路由：`/portfolio` 资产数据（总额、占比、总资产/分类历史、现金）；`/portfolio/stocks` 股票行情（涨跌面板、持仓价值历史、自定义持仓、币安账户余额与合约明细）；`/portfolio/settings` 个人设置（身份、显示货币/涨跌配色、个人资料、币安凭据及受信管理员数据源入口）。币安余额与绑定凭据属于不同模块，凭据继续由个人设置管理。

独立站路由先核验真实session；旧 `/profile` 重定向到个人设置新地址。Console在同一应用路径解析相同页面，旧profile地址保留兼容显示。`PortfolioView` 不渲染重复的页内导航，三个页面只通过侧边栏真实链接切换；`PortfolioBranch` 和 `workspaceNavigation` 发布同一子菜单，顺序为总览、我的资产、自选股。账户菜单移除个人设置入口，原头像、身份和退出保留。独立站不保留“已打开页面”标签栏；上下文标题仍识别三个页面。

发布验证见[三页面回执](../guides/portfolio-pages-release-20261102.json)。

三个分区按需挂载自己的模块：个人设置不请求资产/历史；资产数据不挂载股票热力图、持仓编辑或币安余额表；股票行情不重复资产总额、环图或现金编辑。资产及历史API、所有权、估值与后台观测合同保持下文规则。

资产数据摘要通过 `PortfolioAssetCard` 展示同一 `PortfolioSnapshot.totalUsd`，与占比中心和原有统计使用相同 `useMoney` 格式及个人显示货币；首次未取得快照时显示—，背景刷新保留已有余额。姓名由独立站的服务端 session 或 Console bootstrap 传入，不从卡面字段授权，不新增账户或支付功能。卡面只替换原摘要总额文字，刷新频率、合计算法和数据来源不变；图形与材质合同见[前端设计](../guides/frontend-design.md)。

## 现金、占比与资产历史

`CashAssetModel` 按 session userId/id 隔离现金记录，名称1–80字符，原币种限现有30种法币，金额0–1e12；每用户最多100条。`PUT/DELETE /api/portfolio/cash` 同源且private/no-store，Console有microfrontend同处理器入口。数量/现金金额由用户填写，估值、汇率与所属用户由服务端决定，不连接银行或发起交易。现金按每日FX换算USD，参与总额；热力图仍专注持仓。

`AssetAnalytics` 展示现金、股票（含币安EQ_）、加密资产与合约净权益的环形占比，面积按正值，负债单列且扣减净总额。`PortfolioHistoryModel` 使用用户/小时唯一桶和400天TTL；完整快照替换当前小时记录，不完整响应仅更新尚不完整的记录，不能覆盖已完整的金额。同小时数量或现金调整保留调整前观测；不回填从未记录的账户历史。

`instrumentation.ts` 在单实例OCI Node运行时启动30秒后观测，随后每15分钟检查持仓、现金和币安连接所有者，逐账户补录尚无完整记录的小时。页面关闭后仍记录；构建、非Node或 `PORTFOLIO_HISTORY_ENABLED=false` 不运行。没有分布式定时任务租约，不将该机制宣称为多副本调度。页面读取也记录快照，记录失败不丢当前估值。

`GET /api/portfolio/history?range=day|week|month|quarter|year` 仅返回当前用户，窗口分别为过去1/7/30/90/365天。读取最近最多12000条，按时间返回；采样最多约360点，保留端点与总额桶内极值。估值或账户覆盖变化、超过3小时无观测、组合调整的断点在采样后仍保留，不画成连续价格收益；采样不保证逐持仓所有盘中极值。

部分估值仍可查看已估值资产合计；每点保存估值/账户覆盖指纹，首尾范围不同不显示合计增减，曲线在范围变化处断开，未知余额不按零处理。总资产/分类与单项持仓有独立时间和金额/百分比选择器，最多同时10项持仓，EQ_沿共享资产身份显示公司与股票代码，同币种按币安账户名称区分；其他曲线切换不改变已显示序列颜色；可键盘逐点查看，附期初/期末/金额/百分比表与展开观测表。百分比分母为正期初；零、负或未知基数显示—。估值变化包含现金流、数量调整及汇率，并非投资收益。历史基准为当时USD估值；显示币种采用当前参考汇率换算，不冒充各日期的本币收益。

管理员公共数据源另见[数据源配置](data-source-settings.md)。

## 手动持仓与统一估值

“我的资产”由独立站和 Console 共用 `PortfolioDashboard`。用户搜索现有美股、沪深 A 股和港股，填写正数股数（支持小数，上限 1e12），新增或编辑同一股票的持仓；symbol 经规范化，userId 与 symbol 组成唯一索引。编辑既有记录只修改股数，移除先显示确认弹窗。记录不包含券商交易、成本或收益推算。

`/api/portfolio` GET 返回当前会话的 `PortfolioSnapshot`，PUT upsert 持仓，DELETE 按 symbol 移除。所有数据库条件使用 session userId；客户端身份、价格和金额不参与授权或估值。写入要求精确同源，响应均 `private, no-store`。Console 使用 `/api/openstock/portfolio` 经原网关代理；另有 `/api/microfrontend/portfolio` 同处理器入口。

`getPortfolioSnapshot` 并行读取手动股票的现有 `getLiveQuotes` 与已绑定 Binance 多账户。手动金额为股数乘报价，保留实际币种、delayed/stale 标记；美元统一估值用于合计和矩形面积。非美元使用 Frankfurter/ECB USD 基准每日参考汇率，服务器缓存一小时，并显示汇率日期；USDT 按 USD 近似。没有价格或汇率的资产显示缺价并排除面积，不编造零价或等权；Binance 失败保留股票并明确合计未包含币安。页面可见时每分钟、恢复可见和手动操作后刷新；背景失败保留上次成功快照，离开取消请求和计时器。

`layoutHoldings` 按估值排序、递归二分分配矩形，不设置最小面积改变权重。面积表示统一 USD 金额；股票颜色是相对昨收涨跌，普通币安加密资产是滚动 24 小时价格变化，不是持仓盈亏。颜色深浅对应幅度，持平或缺少涨跌数据用灰色。悬浮、点击与键盘聚焦提供资产、金额、占比和涨跌详情；小矩形隐藏挤压文字但保留可访问名称。

## Binance 多账户只读查询

个人设置调用 `saveBinanceConnection`、`disconnectBinance` 管理单用户连接。输入只经服务器 action 校验，验证前加 AES-256-GCM；32-byte key 来自服务端 `BINANCE_CREDENTIALS_ENCRYPTION_KEY`，userId 同时作为 GCM AAD，防止跨用户搬移密文。Mongo 凭据字段 `select: false`，只有资产请求显式选择 ciphertext/IV/tag。

`/api/binance/portfolio` 和统一持仓查询每次要求 Better Auth session，再以 session userId 查询；响应不缓存。服务端验证 API permissions 要求 enableReading，拒绝可写权限和未知字段，包含开启交易的 enableFutures；不会为了读取合约放宽为交易密钥。各账户实际读取仍取决于 Binance 对该 key、IP、区域和账户类型的支持。

`BINANCE_ACCOUNT_ENDPOINTS` 固定限定八种 USER_DATA 查询：现货 `/api/v3/account`；资金 `/sapi/v1/asset/get-funding-asset`；Simple Earn 活期/定期 `/sapi/v1/simple-earn/{flexible,locked}/position`；全仓/逐仓杠杆 `/sapi/v1/margin/{account,isolated/account}`；USDⓈ-M `fapi.binance.com/fapi/v3/account`；COIN-M `dapi.binance.com/dapi/v1/account`。资金查询是官方 POST 只读接口，不执行划转。Earn 按100条分页并间隔350ms；后页失败、重复ID或不完整数据不作为完整余额计入。

八类读取独立失败隔离，单次请求8秒、私人账户总期限25秒。`accounts` 给出 ok/unavailable 与 access、rate-limit、network、invalid-response 或 unavailable，不将原始供应商错误、key或签名返回浏览器。`partial` 和界面账户列表明确说明缺失；成功空账户与读取失败不同。当前未接入期权、组合保证金、Web3和其他非Simple Earn理财产品。

现货使用 free+locked；资金另计 freeze/withdrawing，并请求 needBtcValuation=true；杠杆扣除 borrowed+interest，逐仓按交易对保留独立记录，负债可为负。合约按各结算资产 walletBalance+unrealizedProfit 计净权益，不重复叠加名义持仓金额或初始保证金。`futuresPositions` 单独提供方向、数量、保证金和未实现盈亏，作为明细展示，不加进总资产。账户/资产/逐仓交易对组成稳定ID，相同币种跨账户不覆盖。资产标识接受Unicode字母、数字与下划线，兼容 EQ_AAPL 与中文代币；只验证英文大写会误拒整个资金/杠杆账户。零余额会过滤，未有报价的合法标识保留缺价状态。

`BinanceAccountDetails` 在当前和保留的旧版资产入口共享账户状态、币种净额/负债和合约持仓表。统一热力图只布局正净值，面积分母为正值合计；负债仍扣减总净值且界面明确说明。合约净权益不以抵押币的24小时价格冒充账户收益，涨跌未知显示灰色。其他币种24小时价格变化也不代表账户投资盈亏；没有成交、成本、费用与划转历史，不计算持仓回报。

无现货交易对的资金账户资产（含 EQ 股票标识）优先保留币安返回的 btcValuation；当其为正且有 BTC/USDT 报价时换算USDT估值并除以净数量得到参考单价。已有现货价格优先，不用未知涨跌伪造0%，界面标注估值方法。BTC报价或供应商估值缺失时继续保留缺价；LD收据类资产不擅自按1美元计价，避免与Earn本金重复。

公共 Binance ticker 与私人账户调用分离。公共 quote 可加入共享行情缓存，私人余额不缓存且不跨用户共享。统一持仓额外按已存在交易对分批查询 24hr ticker；跨 BTC/ETH/BNB 的涨跌按转换链乘积计算，缺失 ticker 保留估值但涨跌未知，USDT 对 USDT 为零。

## 持仓显示身份

`assetIdentity` 把严格EQ_英文股票标识解析为stock，去掉前缀并使用已核实公司名称/内嵌Logo；未知公司保持代码，不猜名称。`binanceEquitySymbol` 同时用于统一组合的标的识别，原始持仓ID不改。股票与数字货币在汇总中分别计数；SPCX名称依据Yahoo公开EQUITY搜索结果核对，证据与品牌摘要在asset-logos-sources.json。

统一 `getPortfolioSnapshot` 对缺少涨跌的EQ_股票按标的代码去重调用现有 `getLiveQuotes`，填充标的股票较昨收的百分比、成交时间和延迟/过期标识，标记 `changeSource=underlying-stock`。仅补充涨跌，不改币安数量、参考单价、估值、合计或分块面积；已有币安涨跌优先，合约净权益与普通加密资产不套用股票涨跌。无有效正价格/有限涨跌数据时保留null，不伪造0。热图、详情和币安明细注明“标的今日涨跌”，属于行情参考，不代表账户或代币投资回报；原始Binance接口合同保持。

普通公司标识兼容美股交易所前缀、A股.SS/.SZ与HK代码别名；BINANCE交易对按已知报价后缀解析基础币。热图按实际空间在大/紧凑方块显示32px/20pxLogo，极小块隐藏挤压文字与图片，但保留可访问名称和可选详情；详情与表格继续显示Logo。LD收据缺价边界不变。

## 显示货币

个人设置的 `CurrencySettings` 提供原币种默认项与30种法币（包括USD、CNY、HKD、EUR、GBP、JPY）。`MarketPreference.displayCurrency` 按账户持久化；`/api/preferences` PUT可独立更新displayCurrency或marketColors，仅对提供字段做原子 $set，防止币种与配色相互覆盖。来源仍是session userId，拒绝非法枚举，要求同源，保持private/no-store；显示cookie仅初始化独立站首屏，数据库是账户来源。初始读取与保存按字段分别使用revision，旧读取不覆盖已开始的保存。

`getExchangeRates` 复用Frankfurter/ECB USD基准日参考汇率，服务器缓存一小时；`/api/exchange-rates` 和对应microfrontend入口要求真实会话，返回过滤后的正有限汇率及日期，无供应商错误透传。`MarketPreferencesProvider` 仅在自选币种时请求，并每小时/可见性恢复刷新；卸载取消请求和定时器。首次失败不编造单位汇率；刷新失败可继续使用带日期的既有参考汇率。

`Money`/`useMoney` 在显示层按 amount / rates[source] × rates[target] 交叉换算，源/目标同币种无需汇率，USDT按既有估值合同近似USD，未知加密资产不挂钩法币。转换金额以≈标识、title保留原金额/币种与汇率日期；缺汇率保留原币金额并明确标识不可换算。股数、币数量、涨跌百分比、后台报价、持仓估值/热力图权重和提醒触发条件不被显示偏好改写。

覆盖资产总额、手动持仓价格/金额、币安净值、合约保证金/PnL、热力图详情与可访问名称、原生市场表/摘要、自选价格/金额涨跌/市值、股票当前/开盘/区间/昨收/市值、提醒列表。合约币本位明细如有已读取结算币的USD参考价格，可借助该估值显示；否则明确保留原单位。市值先从既有millions合同还原货币基本单位再换算，报价fallback保留真实currency。第三方TradingView跨域图表保持供应商原币种，提醒编辑目标继续明确使用报价原币种。

## 行情配色与语言

全站自有行情默认红涨绿跌，个人设置可选绿涨红跌。`/api/preferences` 使用当前会话读取和保存独立的 `MarketPreference`，默认 red-up，PUT 的配色字段只接受两个枚举并要求同源；cookie 只负责首屏初始化，账户数据库是持久来源。`MarketPreferencesProvider` 将 --up/--down 与 soft 变量应用到正文和浮层；初始读取不会覆盖已发起的保存。成功、错误与在线状态使用独立语义变量，不随行情习惯翻转。

Console 正文通过 provider 继承变量，portal 只修改应用专属 overlay root，卸载恢复原样；不改宿主 html。TradingView 仅按供应商支持的颜色字段传参，跨域固定调色板组件仍遵循第三方行为，不声称整张 iframe 已统一。

`LocaleProvider` 将语言保存于 openstock-locale cookie 并刷新 Server Components；根 HTML lang 从 cookie 初始化。字典 `lib/i18n.ts` 提供英文/简体中文，数字、货币、日期、个人偏好、弹窗与受支持的 TradingView locale 根据选择格式化。USDT 等非 ISO 货币用数字加代码显示，避免 Intl 抛异常。外部内容不保证完整翻译。

# See Also

- [认证和数据库](auth-database.md)
- [行情数据](market-data.md)
- [前端设计](../guides/frontend-design.md)
- [Console 接入](console-microfrontend.md)
- [开发配置](../guides/setup.md)

手动持仓保存会用原始完整代码重新查上市目录，以canonical身份核对并采用目录名称；不能只凭客户端公司名证明标的存在。无合格匹配422，目录服务故障503，均不写库。既有持仓数据保持；新建与更新仍按session用户隔离。共享识别/来源/缺失涨跌合同见[行情系统](market-data.md)。
