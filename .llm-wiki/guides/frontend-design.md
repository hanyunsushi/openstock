---
title: 前端设计与组件合同
updated: 2026-12-17
sources:
  - app/globals.css
  - app/fonts.css
  - components/shell/AppShell.tsx
  - components/shell/WorkspaceHeader.tsx
  - components/shell/SidebarMotion.tsx
  - components/motion/PageTransition.tsx
  - lib/loading-region.ts
  - lib/fit-card-balance.ts
  - components/motion/FollowingSurface.tsx
  - components/motion/AnimatedNumber.tsx
  - components/RefreshButton.tsx
  - hooks/useTradingViewWidget.tsx
  - components/Panel.tsx
  - components/IdentityAvatar.tsx
  - components/SearchCommand.tsx
  - components/forms/ChoiceChips.tsx
  - components/views/PortfolioView.tsx
  - components/portfolio/PortfolioAssetCard.tsx
  - components/portfolio/golden-card.css
  - docs/licenses/golden-card-notice.md
  - components/views/AuthLayoutView.tsx
  - components/views/MarketingLayoutView.tsx
  - components/views/LandingView.tsx
  - components/icons/index.tsx
  - components/icons/sf-glyphs.json
  - components/DataTableFrame.tsx
  - components/MarketExplorer.tsx
  - components/shell/WorkspaceActions.tsx
  - lib/constants.ts
  - lib/asset-identity.ts
  - lib/asset-logos.json
  - lib/normalize-asset-logo.ts
  - lib/asset-logo.server.ts
  - scripts/normalize-asset-logos.mjs
  - lib/navigation.ts
  - components/CompanyLogo.tsx
  - components/Notice.tsx
  - components/shell/WatchlistBranch.tsx
  - microfrontend/entry.tsx
  - microfrontend/style.css
---

## 页面加载、占位图与菜单文字

入口 `components/motion/PageTransition.tsx`。`PageTransition` 通过 `ApplicationRuntime` 登记整页等待。行情摘要、首批报价与数据源页使用 `data-page-preparing`，嵌套切换沿用父级准备期。后续刷新由模块负责。空自选、提醒、新闻、持仓与历史图表使用圆形 K，排除登录、正在等待的区域及资产标志。下拉菜单、子菜单和选择列表在独立与嵌入应用共用 `app/globals.css`。

浅色页面点阵为黑色，按钮内继承文字色。下拉菜单和选择列表内的标签、分组、说明与选中项均为 400，嵌套文字同样适用。触发器按按钮类别使用 400 或 500。SVG 的轮廓和填充状态沿用原组件。

# 前端设计与组件合同

采用 Kreeper 第一设计系统，保持 Next.js / React / Tailwind。共用规范来自本机 `kreeper-first-design-system` skill；本指南只记录 OpenStock 的代码映射与例外。样式责任边界使用既有中文分类注释。

## 表面与排版

`app/globals.css` 管理语义变量和共享类。页面为白底；`.hatch` 是浅灰一级展示模块，内部 `.card` / `.bento-tile` 为白色二级内容；三级独立内容使用 `--surface-depth-3`。透明布局容器不计模块深度。普通卡片常态无边框/阴影，可跳转行情卡悬浮仅增加中性阴影。

资产数据页的 `PortfolioAssetCard` 为用户指定的实体卡材质例外，替换摘要左侧旧总额文字。桌面宽360px，窄屏等比缩小，统计与刷新可换至下一行；不改变其他展示卡片的表面。`crd-ui@0.13.2` display 模式提供光标倾斜与低强度反光，React portal 管理正面图形，卸载销毁实例。墨黑钛金属、三边雕刻、金毛浮雕、Kreeper & Co 字样及 #0088FF 姓名保留已确认构图；姓名来自当前会话，余额绑定原总资产与货币格式。品牌用 Fraunces，数字用 Roboto；金额与设计系统同用4.2cqw常规字号（360px卡面15.12px）、550字重与提亮金属字色，右侧24%区域通过`fitCardBalance`对当前绘制文字实测缩放，保留1px余量；监听数字动画、容器及字体变化，卸载断开全部监听。长金额不再按目标字符串长度推断字号，完整金额同时保留title；未知显示—。雕刻/纹理为可重建 SVG，浮雕为 WebP，由 Next/Vite 打包且在 MFE 中保持样式作用域。触屏保留纵向滚动，减少动态停止过渡；来源与 MIT 声明见 `docs/licenses/golden-card-notice.md`。

设计系统共享入口为 `kreeper-first-design-system/references/golden-asset-card.md`：`assets/utils/golden-asset-card.ts`提供框架无关工厂，`GoldenAssetCard.vue`与`GoldenAssetCardReact.tsx`共用材质/资源，业务只传姓名和已格式化余额。OpenStock当前仍使用上述业务集成，未因规范收录替换账户绑定。共享加载位置由`assets/utils/loading-region.ts`和`use-loading-position-react.ts`提供；Vue的`page-loading.ts`也以稳定滚动视口而非异步内容高度计算中心。完整示范的`#golden-card`和`#motion`分别展示卡面状态及内容变高时的定位；这些共享实现不读取真实资产或身份。

`app/fonts.css` 和 `public/fonts/` 自托管 Fraunces / Source Han Serif SC 标题、Inter / Resource Han Rounded CN 正文、Roboto 数字和 Courier Prime 代码；Courier Prime 保留光学度量校准，字体许可原文随文件保留。数字使用 `.num`，代码/符号使用 `.mono`；说明文字和角色保持正文角色。`IdentityAvatar` 根据用户名稳定分配六种身份色，身份与权限/在线状态分离。

行情、自选、资产和架构页表格共用 `DataTableFrame`：外框 18px 圆角并裁切，内距上8px、左右12px、下12px；`.table-scroll` 只负责内部横向滚动。表头固定 F2F2F7；数据区通过 `--table-body-surface` 与实际承载背景交替：白色背景用 FAFAFA，FAFAFA 背景用白色。`.hatch` 提供白色数据区，真实白色 `.card` 提供 FAFAFA；只包裹 `DataTableFrame` 的 `.card` 背景透明并继承承载合同，不增加白色内容层。表格外框下部留白和数据单元格共用该变量。分割线与横向轨道内缩12px，底部留白保留圆角；数值右对齐，无斑马线或行悬浮染色。表头色带通过 ResizeObserver 测量真实 thead 高度，紧凑表格不会留下固定高度的错误色带。

表格配色证据位于 `work/design-review/table-colors-20261029/after-*` 与 `responsive-after.json`：资产页浅灰承载/白色数据区，行情页白色内容卡/FAFAFA数据区，表头色带均为F2F2F7。独立站桌面及390/360px检查保留18px外角、8/12px内距和独立横向滚动；资产680px宽表在299/269px滚动容器中完整保留列。编译Console资产页在1167/390/360px使用同一白色数据区，宿主哨兵前景/底色保持；实际行悬浮仍为白色。canonical示范包含两种承载配色，不以透明包装推断新层级；本规则已随OpenStock独立站与Console发布；其他消费项目未迁移，运行产物归项目权威。

## 导航、表单与反馈

独立站 `AppShell` 保留264/72px桌面侧栏、64px顶栏；1024px以下使用独立抽屉，菜单支持Escape、焦点约束与回到触发器，导航关闭抽屉并复位正文滚动。页面导航统一由侧边栏提供，不渲染或维护已打开页面标签。

侧栏壳层使用白色 `--side`，独立于FAFAFA内容卡片；右边界为1px oklch92%。局部sidebar变量限定前景：常态/归类/footer为oklch55.6%，选中文字为oklch21%/600，功能SVG在悬浮、键盘聚焦或选中时为交互蓝；hover和selected移动面均为F0F0F0，整行文字不染蓝。品牌区与主顶栏共用 `--topbar-surface` 玻璃渐变、22px模糊/1.5饱和度和rgba黑12%底线；品牌标题在侧栏单独使用16/20、500，公开页字号不受影响。收起时40px品牌、16px菜单图形、18pxfooter槽共用扣除边界后的x=35.5px中线，菜单移动面宽40px。

侧栏配色复核证据在 `work/design-review/sidebar-colors-20261029/`：1167px桌面实测白底、正文/辅助/图标状态色、中性共享面和品牌/顶栏同材质；264/72px展开与收起、35.5px中线通过。390px手机300px抽屉使用同一白底/品牌合同，选股后关闭，无文档横向溢出。合成fixture不代表生产或真实行情验收。

`WorkspaceActions` 将资源、语言、身份与退出统一放到顶栏，侧栏 footer 只留折叠按钮。独立站由 WorkspaceHeader 承载；Console 挂入宿主 topbarTarget，不创建额外壳层。Radix 下拉支持键盘、Escape/外部关闭和焦点回归，浮层使用 ApplicationRuntime.portal；退出请求防重入，独立站失败保留重试反馈。账户展示字段不参与授权。

账户触发器常态具有完整1px中性外框、12px圆角和透明玻璃底，32px高（触摸沿44px合同）；悬浮/展开只改变中性底色与图形色，300ms过渡不改变几何。账户菜单在姓名、邮箱下显示管理员/用户标签；独立站使用服务端已按声明有效期归一的role，嵌入使用bootstrap.isAdmin，不根据姓名或邮箱推断身份。

系统设置沿用受保护路由，在侧栏显示独立静态“后台”分组与普通32px“系统设置”叶子，不放入个人设置，也不新增第二套侧栏。叶子使用真实Gearshape/GearshapeFill，选中才Fill。来源选择复用Radix Select及应用portal：18px触发器、中性打开边界、16px白色菜单、40px选项、单一中性待选面、隐藏勾选图形；长选项自然换行，面板受视口约束。社交情绪复选框沿历史系列的16px蓝色圆点合同，原多选与保存语义保持。 来源触发器的常态、悬浮和展开边线为#d1cfc5，键盘焦点以同色内框表示。`.source-select-menu`的专项规则位于Tailwind layers之外，确保16px面板/8px选项角、12px内距和指定轻阴影不被工具类覆盖；内部Radix viewport取消触发器min-width和额外padding，宽度限制为面板内容区，避免右侧裁切。

`.btn` / `.icon-btn` 为 32px 桌面、44px coarse pointer 命中；普通按钮白面中性1px边界，悬浮使用灰色高亮、固定边界；强调按钮蓝面白字，悬浮以84%品牌蓝混合16%白色提亮，外圈从1px过渡到2px。底色与外圈均300ms ease进出，移开恢复，无整体位移/缩放，普通鼠标焦点不锁住悬浮态。填写框白面18px角、焦点蓝色内边线；国家选择使用 Radix/cmdk 原有弹层，投资偏好是原生互斥 radio，保留方向键、name/value 和表单验证。

`SearchCommand` 使用 cmdk 可选结果，支持方向键和 Enter 导航、Escape 关闭；300ms 防抖，关闭、卸载或新查询后忽略旧请求结果。`LoadingIndicator` 在真实请求期间显示 3×3 点阵，系统减少动态时保留 1.4 秒透明度脉冲、取消缩放；缺失行情仍显示破折号和说明，不造零。

搜索弹窗保留18px外角和640px宽度上限，窄屏两侧至少12px。填写框在16px头部内距中独立呈现：40px高、18px角、白底、中性1px边线，focus-within使用蓝色边线与1px内线；内部input取消重复焦点线。关闭按钮与输入间隔8px，独立32px命中，触摸44px；加载点阵不占据关闭按钮位置。结果区左右/底部留12px，白色内面；结果行至少60px、8px/12px内距、8px角，cmdk的data-selected是唯一待选背景来源。公司名使用13px/20px正文，下方以12px/18px显示完整等宽代码与市场类型，窄屏允许换行，不以固定窄列截断代码；Common Stock按当前语言显示。`CommandItem.unstyled`只让搜索结果交还视觉样式，保留cmdk可访问性、事件与禁用结构，国家选择器仍使用默认外观。空结果为role=status，Enter不导航；关闭恢复原搜索入口焦点。短视口固定头部、结果内部滚动，底部留白仍可见。

搜索复核证据位于 `work/design-review/search-20261029/`：独立站1167/768/390/360px和390×300短视口无横向溢出，输入边线、60px行高及完整代码均由实际DOM测量；短视口结果区148px高、底部含边线13px留白。方向键/Enter、查询/空结果、Escape/关闭焦点回归通过。编译Console在1167/390/360px复用同一几何，浮层位于应用portal，宿主哨兵颜色未变，卸载后portal/弹窗均为零。当前使用合成搜索数据，未验收真实供应商搜索或物理触摸设备。

`PortfolioView` 由独立站和 Console 共用，未连接时给出设置入口。身份/资产读取和所有修改仍走既有用户隔离的服务端接口。Authentik 唯一登录、密钥加密与只读权限检查不移入视觉层。

## 持仓、配色与品牌

`PortfolioDashboard` 增加手动股票记录与统一币安持仓，热力图与表格共享同一服务端估值快照。金额递增沿用 `AnimatedNumber`，矩形尺寸/位置400ms过渡，配色250ms；减少动态规则取消几何过渡。`HoldingEditor` 保留cmdk键盘股票选择与Radix焦点约束，股数支持小数；保存中禁用重复操作。详情与接口边界归[个人组合](../modules/personal-portfolio.md)。

币安账户面板使用共享 `BinanceAccountDetails`，逐项显示现货、资金、Simple Earn、杠杆和合约的读取状态。各账户/币种净额、负债与合约仓位分别列示；失败不伪装为空余额。热力图只分配正净值，负债扣减合计，合约权益用灰色而不展示抵押币涨跌。资金账户股票类资产可按币安BTC估值换算，界面说明参考估值，缺少涨跌时保持灰色。账户表继续遵循实际承载背景交替规则与18px完整圆角，移动端由680px表格内部滚动。

自有行情使用 `MarketPreferencesProvider` 的涨跌变量，默认红涨绿跌，个人设置按账户保存反向习惯；错误/成功/在线状态独立于市场色。TradingView仅传支持的方向色配置，不对跨域固定调色板作统一保证。表格按实际币种显示金额，热力图面积使用USD估值，不将不同币种直接相加。

`Brand` 使用 `public/brand/kreeper-logo.png`，40px contain与8px圆角；`app/icon.svg` 为Console同源圆形标签页标志，ICO由该SVG生成。侧栏、认证、公开页面共用主标志。`CompanyLogo` 和 Console 导航共用64px PNG，容器50%正圆、零padding、object-fit:contain；自选36px、行情28px、详情44px、Pulse32px、侧栏16px、热图32/20px保持。所有内嵌与动态图片通过 `lib/normalize-asset-logo.ts` 的 `circle-v2` 同一规则：用边缘采样确认纯色底，透明圆底另校验圆周与角落；仅用前景像素测量范围，不抠图、不重绘。前景按实际最远像素连同像素半径计算圆形安全区（目标半径28/64px），只等比缩小；已处于29.5px安全范围的64px不透明纯色底PNG原字节保留，不自动放大或强制居中。复杂背景无法可靠分离时保留整个矩形并保守缩小，白色圆底铺满；不能保证所有复杂品牌图有相同视觉重量。背景与前景分别适配，不把方形图案拉到圆边，不按证券代码指定44/48px。

输入在 `docs/licenses/asset-logo-inputs/` 按SHA命名，来源、原图摘要、必要的官网横标图形裁取与解码记录归 `docs/licenses/asset-logos-sources.json`；其他既有资源使用现有64px衍生图作为基准，没有声称重新下载核验原图。三张ETF从原始图形重建，裁取位置只是来源选择，不参与缩放规则。Node >=22.18 下运行 `npm run logos:normalize` 重建；`npm run logos:check` 离线校验全部输入、输出与处理记录，禁止把生成物重新当输入。37张内嵌中32张保留原字节，包括全部现有美股及币种；华安/博时/华泰柏瑞与茅台/宁德时代由内容规则计算。

内嵌PNG优先；未覆盖标的经登录后的同源 `/api/asset-logo` 解析与归一化，再显示PNG，失败回退首字，浏览器不直接展示未经适配的外站原图。沪深/港股沿TradingView同交易所、精确代码与普通股校验；基金仅接受已核验的华安/博时/华泰柏瑞/易方达管理人，华安不得误用国泰君安母公司标识。美股沿用FMP固定符号图片；profile仅接受精确符号、HTTPS固定Finnhub stock_logo路径，失败再试FMP；币种沿用jsDelivr cryptocurrency-icons固定版本路径。来源保持，任意URL、重定向、外部SVG资源不代理；请求限时限量、像素上限与2秒Sharp处理超时。成功缓存一天，失败一分钟，最多4并发/100待处理/1000缓存；身份、来源与原生/Console前缀分别入缓存键，卸载或换标的取消回写。Console先发布原导航，再异步补同一PNG，保留32KiB上限。未知标识只代表没有可靠图形，不表示证券不存在。网站主K品牌保持原构图。

自动适配的合成浏览器证据在 `work/logo-normalize-20261101/`：37张完整对照、44/36/28/16px实际组件与390px无文档横溢、全部图像加载成功。自动测试覆盖多种几何、纯色/透明/复杂底、原字节保持、来源限制与可重复生成；部署和真实会话验收归项目权威。

持仓扩展证据在 `work/design-review/holdings-20261029/`：独立站和编译ESM各1440/768/390/360px共8组实际viewport测量，文档无横向溢出，680px宽表在299/269px容器内滚动。360px编辑弹窗横向x=12/right=348，键盘选股、小数股保存后刷新、编辑估值与取消移除通过；零股触发原生无效状态。反向配色保存并刷新后恢复，默认红涨绿跌已复位；Console宿主哨兵与HTML不受影响，取消弹窗并卸载后dialog/scope为零。截图与JSON为本地合成身份、行情和资产验证，不替代真实数据库、SSO或私人币安验收。

## 导航层级、单选与通知

`workspaceNavigation` 发布总览、我的资产（三子页）、自选股（股票children）；资源页仍在顶栏，sidebar:false不进入业务侧栏。独立站 `WatchlistBranch` 从其他页点击文字时进入自选列表并展开，已在自选页时整行点击切换子项；独立箭头始终只切换子项；侧栏折叠时箭头先展开壳层。子项沿原弹簧/错峰和inert关闭边界，显示16px圆形公司Logo与单行公司名，旧记录仅存代码时用已识别公司名；长名称省略，完整名称保留在链接title。总览使用真实SF GridCircle/GridCircleFill，表示聚合总览；行情走势图标保留原ChartLine配对。

`MarketColorSettings` 使用16px原生语义radio、6px白色内点、200ms内圆反馈和100ms按压，外层透明，方向色只在涨跌箭头表达；coarse命中44px，键盘focus-visible独立。顶栏语言下拉16px外角/12px内距、40px行/8px内角，选中与highlight均使用中性面；RadioItem不增加额外勾选槽。Radix菜单移除会覆盖component层的p-1/rounded-md/shadow-md工具类。

`Notice` 共用18px圆角、10px/12px内距、语义浅底与固定图标槽。参考估值为info，读取不完整为warning，错误为error；通知语义色独立于行情配色。

`work/details-review-20261030/` 保存编译MFE及真实Console Shell的合成资产证据。桌面1280px、手机390px菜单/父菜单导航、360/768px自选表内滚动与Logo通过；360/390无文档横溢。生产只读核对与发布事实见[细节发布回执](details-release-20261030.json)，未向真实账户写入偏好或持仓。

## 动效与请求就绪

侧栏由 `framer-motion@14.3.0` 执行共享 layoutId 投影、Presence 与父子 variants；每个列表有独立悬浮面和选中面。共享面使用360/32/0.6弹簧，悬浮透明度/6px模糊包装与投影分层。isolation 位于整个列表，行不独立建立堆叠上下文；所有文字链接 z-index 2 高于移动面的1，退出 variants 从 Presence 当前 custom 读取是否还有活动目标，避免快速跨行与离开时遮字/闪烁。

真实motion.aside设layoutRoot隔离正文滚动坐标；layoutScroll仅绑定实际滚动的motion.nav，导航关闭滚动锚定并隔离滚动链。motion.aside独占264↔72px宽度动画，使用200ms ease-out；壳层 grid 使用 auto 列，不叠加另一套CSS宽度动画。父级content→单一nav错峰节点→文字保持同一variants树；展开文字从x=-20/opacity=0恢复，延迟20ms、逐项30ms。桌面普通行高32px、2px间隙，触摸命中44px，自选子项同样32px单行，触摸命中44px。品牌与footer固定，导航单独滚动；折叠隐藏自选列表，展开保留完整文字。

footer桌面高64px、顶部1px分界，19px/16px/12px内距；使用完整宽度32px高的折叠按钮，18×20px图标槽与16px真实SF ChevronLeftCircle/Fill，图形旋转300ms。折叠横向内距8px并仅显示图形；触摸footer高76px、按钮44px。移动抽屉显示“关闭菜单”，执行关闭与焦点回归。来源及修改声明在 `docs/licenses/sidebar-motion-notice.txt` 和 `QINGZHOU-LICENSE.txt`，不改变上游项目整体许可证。

`FollowingSurface` 为市场、语言等选项提供单一指示面，按实际 option 几何、字体、ResizeObserver 与滚动重新测量。市场/语言跟随鼠标和键盘焦点，离开回归当前选择。位置/宽度 240ms，首次测量不从零宽度播放。移动抽屉退出保留 240ms 可见过渡，关闭时 inert 防止隐藏链接获得焦点；手机使用完整展开的标签，不继承桌面折叠文字状态。

`PageTransition` 按当前路由准备内容，嵌套首次揭示交给外层，市场切换只重建市场正文并保留选择条。准备态首帧隐藏/inert，等待显式 `data-page-preparing` 请求标记连续两个渲染帧安静，再等字体（上限1800ms）/非lazy图片（最多8个、上限1600ms），复查请求。点阵加载器移除两帧后，189ms 遮罩淡出，内容块1008ms裁切揭示（50+i×38ms），标题/说明1008ms上移（176+i×16ms）；结束取消动画并发出 `openstock-page-ready`。服务器 Suspense fallback、嵌入 Data 和资产首次请求提供准备标记；背景刷新不重播整页。加载反馈通过 `loadingScrollport` 找最近稳定滚动容器，`loadingCenter` 计算其与 visualViewport 的交集；页面内容只限定横向范围，异步页面高度不参与纵向中心。无滚动容器时使用可见视口，嵌入则排除正文以上区域；不可见时隐藏。首个 layout effect 在显示点阵前完成定位，ResizeObserver、滚动与可见视口事件响应壳层变化，卸载清理观察器/监听。清理取消帧、计时器和旧动画；资产请求与嵌入 Data 在离开时 abort，不允许旧响应覆盖新页。

`AnimatedNumber` 等待外层准备/揭示完成，再执行650ms ease-out cubic；更新从当前显示值继续，后台770ms兜底，卸载释放帧和计时器。屏幕阅读器读取真实终值，缺失行情不进入数字动画。`useReducedMotion` 订阅系统偏好变化；减少动态仍等待请求，页面直接终态、组件取消位移，数字直接真实值；CSS点阵只做温和透明度循环。

`RefreshButton` 使用SF ArrowClockwiseCircle/Fill原轮廓，请求loading切换真实填充，悬停/焦点180°/400ms，实际请求360°/800ms，禁用和aria-busy同步；减少动态停止旋转。FAQ按自然内容高度200ms展开/140ms收起、箭头250ms，快速反向操作从当前状态继续。Radix搜索/提醒弹窗保留进出场和原焦点约束；搜索额外记录触发元素，Escape/关闭后恢复。Binance解绑为受控确认弹窗，250ms进入/200ms退出、只做缩放/透明度；请求中禁止重复提交/关闭，失败保留弹窗，取消不触发删除。

TradingView脚本/iframe load提供模块点阵，脚本错误或15秒未加载提供本地重试；iframe load只证明嵌入文档加载，不能证明内部行情服务健康。第三方不阻塞整页揭示。全屏FLIP过渡保留同一iframe，原位置维持高度，Escape退出、焦点和body滚动锁随生命周期恢复。

本地动效证据位于忽略目录 `work/design-review/`：侧栏/滑块/加载门控/FAQ/刷新/数字逐帧JSON、页面揭示GIF及截图；六宽度24组独立页面、三宽度9组编译嵌入检查通过。合成慢请求、失败/重试、快速离开、搜索/确认取消、图表同实例全屏与MFE卸载已复核。减少动态的React门控和运行中偏好切换使用本地模拟media分支；并将源码中的减少动态CSS规则应用于本地fixture，核对点阵1.4秒脉冲、旋转停止和过渡终态；未修改macOS设置或声称物理系统开关已实测。原先66/27组静态布局证据与本轮动效检查是分开的快照，不合并成重复覆盖数量。

## 行情分组、表格和时间范围

`MarketExplorer` 为 US/CN/HK/crypto 提供本地 `.data-table`，使用现有认证 `/quotes` 接口；US 仅移除 NYSE/NASDAQ/AMEX 前缀，A/HK/BINANCE 的原符号保留。按市场批量请求，首次请求提供准备标记；手动刷新、可见性恢复与 cached 每小时/realtime 每15秒沿后端共享缓存读取，卸载取消请求/定时器，旧市场响应不覆盖新市场。缺价和失败显示破折号及说明；真实返回的 currency、delayed、stale 决定格式和状态。

走势和报价各自保留分组选择，使用设计系统“切换路由”的圆角滑块外观，不使用“二级切换路由”的下划线。`.route-switch` 高40px、内距4px、外角16px，选项高32px、6px/14px内距、13px/20px正文；轨道F0F0F0、跟随面FAFAFA、内角12px。`FollowingSurface` 按真实几何240ms跟随悬浮/键盘焦点，离开回归选择；悬浮不提交分组。触摸轨道52px、选项44px。

走势表内股票按钮驱动选中图表；时间范围复用同一圆角滑块，绑定官方 mini-symbol-overview 的 dateRange 1D/1M/3M/12M/60M/ALL。`.market-explorer` 的16px内距（768px以下12px）与16px间距保证选择器不贴卡片边缘。股票或范围变化更新真实 iframe 配置，保留 TradingView 图形和署名。热图、新闻和股票详情的其他 embed 保留。原生报价可切到官方 TradingView 报价；未覆盖的 IN/DE/CA/AU/FX 继续使用官方报价。跨域供应商内部表格不注入 CSS，不承诺其字体或授权范围与本地表格相同；US 原生报价优先使用已有服务端 Finnhub key，缺失/失败/空报价由 Adapter 腾讯备用，备用带延迟标识。

当前合同复核位于 `work/design-review/contracts-20261029/`：1440/1167/768/390/360五宽度独立工作台、1440/768/390/360四宽度编译Console布局无页面横向溢出；18px表格圆角、12px内缩线及表头实测色带、16px/12px时间选择器内距通过。自选和公开架构页在390px继续保持内部横向滚动。展开逐帧证据保留30ms文字错峰，快速反向切换恢复264px和全部文字；强调按钮实际悬浮进出改变底色/1px→2px外圈，位置和95×32px命中盒保持。实际分组和3M供应商参数、SF账户菜单及portal卸载清理通过。合成身份/报价用于本地布局，真实供应商图表与合成表格证据分开，不代替生产身份或私人资产验收。`details-20261029/` 是此前细节阶段证据，其中Ionicons图形不代表当前SF实现。

## 显示货币控件

个人设置在显示偏好内复用原Radix选择下拉菜单，支持原币种及30种法币，使用现有中性选择器与16px菜单表面。触发器和所有选项有data-testid，保持键盘选择/取消、保存禁用与失败提示；币种码和本地化名称并列。金额沿现有数字字体，换算使用≈与原币title，缺汇率明确回退；具体公式与权限归[个人组合](../modules/personal-portfolio.md)。

本地合成验证在 `work/currency-review/`：人民币、日元交叉换算与刷新恢复，自选/股价/市值/持仓/热力图一致；失败不修改币种或伪造换算。编译ESM在390px iframe（375px内容视口）无文档横溢，243px选择器与275px表框内680px表格局部滚动。该frame验证不等于生产手机或真实账户保存验收，生产事实由权威/发布回执维护。

## 公开页面与嵌入边界

公开/登录路由负责服务端会话和数据读取；`MarketingLayoutView`、`LandingView`、`AuthLayoutView` 负责共享外观，Landing 的真实 `ProductPreview` 由服务端通过 slot 提供。`.public-section` 显式约束宽度，保证公开页在普通文档流与 Console flex 容器内均可收缩；说明段落允许长配置变量换行。窄屏顶栏保留品牌图形、语言和登录入口。

TradingView 使用官方浅色参数与蓝色趋势线，仍为第三方 iframe，不注入其内部样式或改变供应商授权限制。

功能图标按用户明确要求使用真实Apple SF Symbols Regular默认/Fill配对：`components/icons/index.tsx` 保留50个语义映射，复用 `sf-glyphs.json` 的80个原始图形。40个来自设计系统已有原始子集，其余40个来自同源仓库固定提交 `2a0100e93e11a22ea0ff5e0530efd10e2cf0d243` 的data-only导出；保持原path属性、viewBox与纵横比例，每个图形保留来源URL和原导出SHA-256。DOM标注真实导出名、Regular及变体；默认轮廓，真实选中/展开/加载才Fill，hover只变色。所固定集合没有裸Star/StarFill导出，自选语义使用真实Bookmark/BookmarkFill，不伪造SF名称或改画路径。

方向箭头沿设计系统例外保留Lucide单变体几何，不加外圈或切Fill；侧栏footer仍使用SF圆形方向配对。GitHub品牌沿用Ionicons logo-github原图与MIT许可。OpenStock主Logo与favicon沿用户要求共用Console的Kreeper资源，保持OpenStock应用名称；企业Logo属于数据品牌图形，不使用功能SF符号代替。映射和第三方条款在 `docs/licenses/sf-symbols-mapping.json`、`SF-SYMBOLS-NOTICE.md`、`LUCIDE-LICENSE.txt`、`IONICONS-LICENSE.txt`。Apple图形条款独立于封装MIT许可，尚未确立跨平台发布权；本次用户授权部署不视为图形授权证明。

Console 只接共享正文和独立作用域的应用顶栏操作；不创建第二套侧栏/顶栏。资源包需连同 `fonts/` 一起安装，并保持 `CONSOLE_MFE_ASSET_BASE` 的版本路径。样式隔离与生命周期见 [Console 接入](../modules/console-microfrontend.md)。

匿名访问受保护路由时，`App` 为正文增加 `.openstock-sign-in`，登录提示整体在宿主顶栏下的可用正文区域水平、垂直居中。最小高度优先读取宿主 `--console-page-height`，未提供时使用 `calc(100dvh - 64px)`；上下留白对称为24px，短屏允许自然滚动，不固定提示高度或裁切错误信息。仅改变布局，保留原登录按钮与认证流程；公开资源页和已登录页面不应用此居中规则。

本批真实双入口及动态A股/华安ETF标识验收与运行产物见[标识发布回执](logos-release-20261030.json)。

基金前景安全区修正及线上验收见[比例发布回执](logo-fit-release-20261101.json)。

通用Logo系统的发布和只读线上验收见[系统发布回执](logo-system-release-20261101.json)。

# See Also

- [页面与自选股](../modules/ui-watchlist.md)
- [验证](testing.md)
- [项目权威文档](../../docs/project-context.md)

多账户本地合成验证见 `work/binance-accounts-review/`：1280/390px无文档横溢，手机299px表框内滚动，表头F2F2F7、正文白色，8项状态及负债/合约计算有独立单测。该证据不代表真实私人账户读取成功。

## 原生图表顶层与宿主滚动锁

功能菜单为Radix非modal菜单，保留键盘、外点关闭。现金等真正模态弹窗仍锁滚动；宿主body[data-scroll-locked]保留16px轨道，移动端继续零留白。市场路由轨道#F0F0F0、跟随面#FAFAFA、中性文字沿设计系统路由切换合同。

TradingView同一dialog元素以showModal进入浏览器top layer，原槽位高度保留，工具栏44px/触摸56px与供应商内容分离。Escape恢复普通布局与焦点。圆角18px及1px边线在普通/全屏保留。

circle-v2保留既有来源与同一内容适配规则；透明底且85%以上可见像素近白时，使用深灰承载保留原白色图案，修复Visa等白标消失，不按股票代码放大或换源。

## 资产分区与规范图表

资产/股票/个人设置路由和模块归属由[个人组合](../modules/personal-portfolio.md)维护。独立站与Console只由侧边栏提供页面导航；独立站不渲染“已打开页面”会话标签栏，资产三页不重复渲染页内路由切换，顶栏、搜索与账户动作保留。壳层为64px顶栏与剩余可滚动正文两行布局。“我的资产”在总览下，三子项沿普通32px行和2px间距，16px SF Regular图形分别为GaugeWithNeedle（资产数据）、ChartLineUptrendXyaxisCircle（股票行情）、Gearshape（个人设置），真实选中切对应Fill，hover只变色。

`components/charts/engine.ts` 按需注册ECharts5.6.0 Line/Pie、Grid/Legend/Tooltip/Aria、Canvas；`EChart` 在可见且Roboto就绪后初始化，原生入场/更新过渡，复用实例/series id，ResizeObserver跟随布局，系统低动态关闭绘制动画，卸载释放实例和监听。字体/绘制失败保留明确提示和完整文本数据。引擎采用Apache-2.0，原LICENSE/NOTICE在docs/licenses保留。

环图使用52%/76%内外径、白色2px扇区分隔和原生强调/提示；分类原序沿AntV G2 category10，辅助文字/灰阶沿Apple图表合同，金额/时间/数值轴用Roboto和现有币种格式。白色二级绘图区与FAFAFA承载模块区分。历史线采用真实时间轴、非平滑、多线型，null与breakBefore插入的空点保持间断；原生图例及金额/百分比查询更新。总额图例提供同步键盘筛选，持仓通过圆形多选控件控制最多10条线。

持仓复选框保留原生checkbox语义，16px圆形/6px白内点、200ms圆内过渡、键盘outline、44px触摸命中。观测提示区独立grid，12px项间距/16px上距；信息和警告采用15%语义浅底、SF真实Fill反馈图形、中性正文、18px圆角，无边框或阴影。控件/图表只改呈现，不改变收益与缺失数据定义。

侧栏唯一导航和子页SF图形的生产验证见[导航修正回执](sidebar-navigation-release-20261102.json)。

## 透明磨砂顶栏

`app/globals.css`在业务`.topbar`局部覆盖`--topbar-surface:transparent`，保留22px模糊、64px和原分割线；不支持滤镜时使用`--page`。侧栏品牌、营销公共Header与账户控件的独立表面保持，较早MFE动作组根scope修复仍为独立本地dirty变更，未夹带到本次磨砂发布。

共用材质合同由`kreeper-first-design-system/references/topbar.md`维护；源码/浏览器与发布状态分别由[项目权威](../../agent.md)记录。

发布身份、回滚和生产验收边界由[项目权威](../../agent.md)与[共享回执](/Users/hinaw/console-kreeper/.llm-wiki/guides/frosted-release-20261113.json)维护，不能把CSS夹具视作已登录业务验收。
