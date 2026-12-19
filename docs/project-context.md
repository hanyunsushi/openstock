<!-- Read-only export from local agent.md; edit canonical authority then npm run docs:sync. -->

## 2026-12-19 组合历史采样与图表选项（已发布）

源码 `ae585d90324e24e0592d7f0bdbd0f4a42603bad1`。Console 版本 `console-20261219-optimize-a`。独立站仅在 Vercel 环境加载其统计组件，修复 OCI 登录页把 HTML 当作脚本执行的问题。内嵌构建使用 6426396，独立站使用 ae585d9。332 项测试与 32 项行情适配器测试通过，原套件另跳过 4 项。Chromium 与 WebKit 复验无脚本错误。数据库及行情适配器未换版。

切换前恢复点 `/home/ubuntu/oci-recovery/openstock/20261219T145041Z`，异机副本已复核。保留当前版本和三个回滚版本。

332 项前端及服务端测试通过，4 项按原套件跳过。行情适配器 32 项通过。Next 生产构建、嵌入构建、类型检查和改动文件 ESLint 通过。55 组历史样本与原实现一致。未使用真实行情账户或组合。 详见[实现说明](../.llm-wiki/architecture/data-flow.md)。

---
title: OpenStock 项目权威文档
project_root: /Users/hinaw/openstock
wiki_index: /Users/hinaw/openstock/.llm-wiki/_index.md
updated: 2026-12-19
---

## 页面加载、占位图与菜单文字（2026-12-17，已发布）

浅色页面点阵使用黑色，整页等待由 Console 与子应用共享，独立站保留自身反馈。空状态使用设计系统圆形 K。菜单内全部文字及纯文本入口为 400，实心按钮为 500。331 项测试通过，4 项外部模型集成测试跳过。类型检查、Next.js 和微前端构建通过。登录页在无数据库的隔离构建配置下返回 200，模拟自选数据与失败重试核对了点阵和空态。

发布源码 `c4824cd74b15f9a695cfe18b7d123f0f026c8d15`。Console 版本 `console-20261217-loading-a`。镜像摘要 为 `sha256:79a4233570aca4bf8afd4c14543dca2911a833dad898d84e23a028149fd97692`。回滚入口 `openstock-openstock:rollback-loading-20261217-7715523`。

Next.js 15.5.28。行情适配器 32 项测试通过，独立站匿名访问登录、受保护页跳转、未认证 API 以及沪港行情均符合预期。原有 Vercel 统计脚本路径返回 HTML，浏览器仍报告脚本解析错误，登录页可展示。

本次恢复点 `/home/ubuntu/oci-recovery/openstock/20261217T041933Z` 及私有异机副本已按清单核验。保留当前和三个回滚版本。本轮未做生产登录写入、实体 iOS 验收或完整恢复演练。

## 四项目控件发布（2026-12-16）

独立站和内嵌版共用 Inter 与 IBM Plex Sans SC。账户、语言和资源触发器使用纯文本，保留原 Fill 图标状态。现金币种与账户币种复用选择器。菜单和表单选择保留原键盘及焦点语义，按可视视口决定浮层位置。原有顶栏根节点白底修复一同发布。

发布源码 `77155233860c9b2a37dd1ddd96756c1b4eb4322e`。Console 当前版本 `console-20261216-controls-a`。镜像摘要 `sha256:063ad0a5977035950230477289c4afc6b0080be1ab4d2c9ef5e528e4fbc4d4b4`。回滚入口 `openstock-openstock:rollback-controls-20261216-7d6f650`。

应用 331 项通过，4 项按原配置跳过。适配器同版隔离容器 32 项通过，类型检查和索引通过，146 个定位标记零缺口。生产匿名受保护接口、A 股和港股行情及 25 个源站资源通过。旧版已接入的 /_vercel/insights/script.js 在 OCI 返回登录 HTML，浏览器报告脚本语法错误。未改动统计配置。

公网 Chromium 在 1280px 和 390px 模拟触屏检查八个入口，共 16 个样本。抽查的纯文本与实心操作分别为 400 和 500，按钮高 32px 和 44px，无横向溢出。未做生产登录写入、iOS 真机或完整恢复启动演练。

项目保留当前运行版本与三个回滚。代码回退不覆盖数据库。[发布记录](../.llm-wiki/guides/controls-release-20261216.md)

## 路由揭示结束闪动（2026-11-23，独立站和 Console 均已发布）

在本地 Console 加载与现网相同的 OpenStock 嵌入产物，关于、帮助、自选股切换中捕获遮罩在渐隐终点后恢复为不透明一帧。共享 `PageTransition` 改为 React 提交 ready（遮罩已经卸载）后再清理 WAAPI 填充和发出就绪事件；保留正常/减少动态分支、就绪条件、原始动效及接口。浏览器回归断言事件发生时 `data-page-phase=ready` 且无遮罩，详见[Console 接入](../.llm-wiki/modules/console-microfrontend.md#共享页面与样式)。源码提交 `bda6113a765a4aac70e6a590d08afe3a4ca09d29`；该修复已随 Console `console-20261123-route-a` 发布。Console 公网 Chrome 匿名关于/帮助切换无罩回闪；本次独立站单独发布，未重新切换 Console。见[Console 发布回执](/Users/hinaw/console-kreeper/.llm-wiki/guides/console-20261123-route-release.json)。

独立站 Web 镜像 `openstock-openstock:route-bda6113`（`sha256:7d6f65045fd102cf47080babc6f7eb127861896fe3a6aeff501d31822c7adc06`，Next BUILD_ID `ReA71Rx3_PSyhs7bYqHUR`）。由 451 文件的干净源码、冻结依赖构建；328 项应用测试（4 跳过）、32 项行情适配器测试、TypeScript、113 文件/145 locator 通过。只替换 Web；MongoDB、行情适配器及正式挂载、Compose/.env、其他容器和三项服务不变，12 容器均健康。保留旧 Web `frosted-20261113:openstock` 与此前两份应用回滚，不删除卷、镜像或恢复点。

公网 8 路由与 25 静态资源摘要通过。旧版在同一 Chrome 路径提前撤销遮罩；新版 1280×800 正常动效和 390×844 触摸/减少动态模拟，关于→帮助均为同文档切页，两次就绪时 `ready` 且无遮罩，无提前取消、无横溢或 Next 静态资源错误。Vercel 专用统计脚本在 OCI 返回 HTML 的控制台报错修复前后均存在，不属于本次路由问题。匿名跳转/API 防护、Authentik 登录入口及 A/HK 样本行情通过；未验证真实账号业务和 iOS/iPadOS 真机。

切换前仅暂停 Web 做一致性备份。OCI 恢复点 `/home/ubuntu/oci-recovery/openstock/20261122T173537Z`（Mongo `mongorestore --dryRun` 验证）；6 份清单文件及 manifest 已校验并备份至 `~/.local/share/oci-recovery/20261123-openstock-route/`，未做完整恢复启动演练。详见[独立站发布回执](../.llm-wiki/guides/openstock-20261123-route-release.json)。

## 独立域名优选接入（2026-11-13）

`stock.kreeper.cc`已切DNS-only CNAME到现有edge，SaaS主机名/证书均Active，专用Proxied回退为`stock-oci.kreeper.cc.cd`，最低TLS1.2、DCV委派与ownership验证齐全。公共解析、正式Host/SNI、页/健康与JS/CSS摘要通过；配置和测量边界归[共享路由指南](/Users/hinaw/console-kreeper/.llm-wiki/guides/cloudflare-optimized-routing.md)及[回执](/Users/hinaw/console-kreeper/.llm-wiki/guides/managed-edge-routing-20261113.json)。应用镜像/业务数据/认证配置和进程保持，website不改。回滚只恢复本批私有备份的原Proxied Tunnel CNAME，不覆盖共享Tunnel后续变更；无三网提速或新增生产已登录完整业务验收。

## 透明磨砂顶栏（2026-11-13，已发布）

源码`7269005`，独立镜像`frosted-20261113:openstock`及Console MFE均上线。328项Vitest、类型检查、适配器32项和生产A/HK只读行情通过，4项测试跳过。Web容器健康，Mongo卷及适配器image/ID/挂载保持；适配器在一致性备份窗口恢复启动，不能说本轮未重启。较早的MFE动作组根scope局部dirty修复未夹带到该源码检查点。

实现合同归[对应模块](../.llm-wiki/guides/frontend-design.md)，本地视觉证据位于`/Users/hinaw/console-kreeper/output/frosted-sync-20261113/`；共享运行与保留明细归[Console回执](/Users/hinaw/console-kreeper/.llm-wiki/guides/frosted-release-20261113.json)。发布前一致性恢复点及当前源码/增量在`~/.local/share/oci-recovery/20261113-frosted/`私有保存。没有新增生产已登录完整业务、物理触摸、其他引擎或完整恢复启动演练验收；CodeGraph MCP不可用。



## 来源选择器双入口发布（2026-11-03）

线上只读复现Radix菜单viewport最小宽度叠加内距导致右侧裁切，Tailwind utilities覆盖专项选项内距/圆角及菜单阴影。修正仅作用于来源选择两项：触发器按规范使用#d1cfc5中性边线，键盘焦点留在控件内；菜单专项置于utilities之后，viewport按面板内部宽度，恢复12px菜单内距、8px选项角及指定阴影。原40px桌面与44px触摸下限、长选项换行和业务保存语义保持。实现归[前端设计](../.llm-wiki/guides/frontend-design.md)。

MFE构建、TypeScript和113文件/145locator零缺口通过；本地实际编译Host+MFE与独立站组件核对两项菜单，40px选项、16/8px角、对称13px含边线净空、无内部横溢，键盘待选/Enter/焦点恢复通过；360px编译Console菜单仍完整且页面无横溢。证据在忽略目录work/source-select-20261103/；390px独立站iframe操作受浏览器工具限制，未宣称该项验收；线上管理员声明已过期，Console拒绝访问、独立站回个人设置均正确，本批没有绕过权限或写真实配置。

源码`a4ecce8da8cd5b06921cb7af08ee10b2fe272e82`已推送main/openstock-kreeper/codex分支且三个CI成功。328应用测试/4跳过、32Adapter、类型、113文件/145locator零缺口与449文件干净源码Next/MFE构建通过。Web `openstock-openstock:select-a4ecce8`，OCI manifest `sha256:9ad286be125ee5c873fcb2af4a6ad3a40fef442d5b3c40a16432bb93aff81dc0`、config `sha256:45edede6e19df156e50f37b78a785b157f392bd93ee0a25a2f1bcce3bd084059`。Console批次`console-20261103-openstock-select-a`从实时ai-sidebar-a派生，1226manifest/1193项Host及其他应用保持；收尾current已由并行AI推进至`console-20261103-ai-sidebar-style-a`，previous为本批，30个OpenStock文件和a4ecce8源码逐字保持，保留AI9fecae91f。Host8c840bd未重新构建。

激活与并行更新后各86公网、8字体range及双入口OIDC通过；清理后12容器healthy、其他11容器/三服务/.env/Mongo挂载与Adapter保持，A/HK报价、Mongo和400天TTL通过。恢复点OpenStock20261103T045342Z（Mongo dryRun）、Console20261103T045349Z；私有异机`~/.local/share/oci-recovery/20261103-openstock-select/`核验449源码、1226完整Console、11恢复材料/2清单和独立Web镜像10层，0700/0600、未另加密、未完整启动恢复。Console和基线压缩归档通过已知payload精确重构，压缩SHA与服务器原包一致；服务器源码从旧包加差量重建，449内容摘要匹配，不把压缩元数据等同于本地原Git归档。

本批seal/apply仅清1暂存路径和2旧Web标签，Web保留045431Z/030051Z/091424Z三回滚，Adapter原集合保持；并行Console批已核验4904manifest/582递归引用/451兼容文件并保留current加openstock-select-a/ai-sidebar-a/openstock-admin-a三完整回滚，本批不操作其共享清单。验收边界和[脱敏回执](../.llm-wiki/guides/source-selector-release-20261103.json)保持一致；没有新增生产菜单正向、物理触摸/低动态/其他引擎验收。下方为历史批次证据。

## 后台工作区双入口发布（2026-11-03）

OpenStock源码`b592edc2380cb32ac8a67c5c3c46525b0062fe88`、Host`8c840bd9489280fbddf2cc2d1663340f4cdfcbd5`与canonical设计系统`187e9e3`已提交推送；OpenStock三个源码CI成功。独立站与Console发布后台静态标题/系统设置、来源控件和账户身份/常态外框，同时包含匿名登录提示居中、侧栏投影根隔离和黑卡绘制宽度拟合。Web `openstock-openstock:admin-b592edc`，OCI manifest `sha256:eab0219d60012a720c8234ca1ee31277375e11ee6cd905165d2f5baa5f3fa88a`、config `sha256:715c4ee6b2d9c120ad7b24ac6228007d532118b87ebc76df996b536db19c3cea`。Console当前`console-20261103-openstock-admin-a`、previous`console-20261103-sub2api-sf-a`；检测并行AI切换后重新以实时基线派生，1226manifest和其他应用1156文件原字节保持。只替换OpenStock Web，12容器healthy，其余11容器/三服务/.env/Mongo正式挂载保持，Adapter不变。

328应用/4跳过、32Adapter、49Host、类型/定向lint/113文件145locator零缺口及干净449/178源码Next/MFE/Host构建通过；共享类型/合同/隔离构建通过。86公网、8大字体range及两个OIDC入口PKCE/nonce/host-only Cookie与无效code拒绝通过。双入口真实登录只读确认资产页、黑卡拟合及桌面无横溢，账户按钮32px高/12px圆角/1px常态边框。当前管理员声明在2026-11-03T02:14:33Z（北京时间10:14:33）过期，账户正确显示用户、后台API/页面拒绝；管理员正向生产页面验收需重新经Authentik登录，未修改角色或绕过期限。360/390px后台交互属于本地编译合成验收，不冒充生产手机验收；原偶发侧栏回弹仍未稳定复现，不宣称根因已根除。

恢复点OpenStock`20261103T025758Z`（Mongo dryRun）、Console`20261103T025805Z`；私有异机`~/.local/share/oci-recovery/20261103-openstock-admin/`核对449/178源码、1226完整Console、11恢复材料/2清单及独立Web镜像10层，0700/0600、未另加密、未完整启动恢复演练。当前加sub2api-sf-a/openstock-golden-a/marketing-week-dates-a三完整回滚；4900manifest/595递归引用/466兼容资源核对后seal/apply精确清3路径和2旧Web标签。Web保留030051Z/091424Z/185508Z，Adapter原三份保持；清理后健康、挂载、Mongo/400天TTL和A/HK报价重验通过。无真实金融/偏好/密钥写入，未新增物理触摸、OS低动态或其他引擎验收。脱敏证据见[本批回执](../.llm-wiki/guides/admin-workspace-release-20261103.json)。下方细节证据与历史批次仅对应各自范围。

## 后台系统设置与账户菜单（2026-11-03，已发布）

按用户要求将数据源管理入口移到独立“后台 → 系统设置”，后台为无展开动作的一级标题，个人设置移除旧入口；独立站和Console保持原后台路径。两项来源下拉与情绪复选框采用现有设计合同，账户按钮常态具有完整外框，账户菜单显示服务端有效声明确认的管理员/用户身份。业务合同归[数据源配置](../.llm-wiki/modules/data-source-settings.md)，视觉归[前端设计](../.llm-wiki/guides/frontend-design.md)。

328应用测试/4跳过、TypeScript、定向lint、前端索引零缺口、Next/MFE及Host类型/测试/构建通过；新增bootstrap身份/菜单回归覆盖过期声明。实际本地编译Host+MFE与独立站组件核对静态标题、个人/系统路由、两种身份标签、键盘下拉和合成保存；360px嵌入与390px独立站无横溢，手机键盘抽屉导航正常。截图/构建材料在本机忽略目录`work/admin-ui-20261103/`；没有真实配置/凭据写入，未新增物理触摸/其他引擎验收；生产激活与权限限制见本页发布合同。

## Console匿名登录提示居中（2026-11-03，已发布）

匿名受保护页面的登录提示在顶栏下正文区域居中，公开资源和已登录页面不变；实现合同归[前端设计](../.llm-wiki/guides/frontend-design.md)。MFE构建、类型、定向lint和前端索引通过；编译MFE本地合成宿主1280×720与360×800提示中心误差0、无横溢，390×300短屏自然滚动；合成登录失败提示可见、按钮可重试，帮助页排除居中。证据位于本机忽略目录`work/sign-in-center-20261103/`，未改认证权限或写真实账户；本批已随页首版本发布。

## 管理员身份诊断（2026-11-03，只读核对）

生产Authentik的`authentik Admins`组当前成员为登录名akadmin、显示名Hinaw，激活且is_superuser为true；OpenStock同名用户仍存role=admin，但roleClaimExpiresAt为2026-11-03T02:14:33Z（北京时间11月3日10:14:33），核对时已过期。配置group=authentik Admins、claim=groups匹配，未更改组、权限或会话。当前应用只在OIDC回调写入role/ID-token exp，没有后台续验；有效登录状态与管理员声明期限不同，过期会由bootstrap/个人设置/requireAdmin一致降为非管理员。退出OpenStock后重新经Authentik登录可重新取得声明，单纯刷新不续期；自动续验未实现，不可通过移除期限校验来绕过。代码合同归[认证与数据库](../.llm-wiki/modules/auth-database.md)。

## 侧栏坐标隔离与黑卡金额拟合（2026-11-02修正，11月3日发布）

独立站发现layoutScroll误绑aside而非真实nav，已移到nav并给aside增加layoutRoot；Console sticky MotionRail同步独立投影根，保留原宽度、共享悬浮、子菜单与错峰。普通/长菜单滚动切页尚未稳定复现用户原始偶发回弹，不能断言已定位唯一根因；修正后本地独立站444帧、Console277帧侧栏纵向坐标变化0。浏览器合成正文滚动与菜单滚动、资产/设置/股票切换和收起均检查，该阶段生产仅只读查看；本批激活见页首，生产未新增逐帧采样。实现归[前端设计](../.llm-wiki/guides/frontend-design.md)。

金额确有可复现缺陷：目标变短即放大字号，旧值动画尚在，合成6币种/360及280px卡宽最大越界117.64px；静态三位小数币种也有约0.26px误差。改按当前绘制宽度拟合并留1px余量，数字动画、字体加载与容器变化均重新测量，卸载清理监听；长数、负数和长→短过渡逐帧均零越界，不截币种或小数。扩展8币种（含阿拉伯数字/RTL）、16组卡面、零与未知也通过。canonical工厂、React/Vue共享样式和5191示范同步；326应用测试/4跳过、49Host、3项新增宽度/字体/卸载回归、项目/Host/共享类型及MFE/Host/示范构建通过。验证材料在本机忽略目录`work/sidebar-stability-20261102/`；本批已随b592edc发布，原始合成证据不视作偶发问题的生产根除证明。

## 金毛黑卡、稳定点阵与余额放大（2026-11-02，已发布）

资产摘要替换为用户确认的 Kreeper & Co 墨黑钛金毛卡面、三边雕刻及蓝色姓名；绑定原总资产、会话姓名和显示货币。桌面宽360px，窄屏等比缩小；常规余额字号3→4.2cqw、字重550、金属字色#DDE1E3，长金额按长度适配，线上当前金额实测14.4px。点阵按稳定正文滚动视口首帧定位，不随异步内容高度移动。实现、资源/许可及canonical复用入口归[前端设计](../.llm-wiki/guides/frontend-design.md)，数据绑定归[个人组合](../.llm-wiki/modules/personal-portfolio.md)。

Web/MFE源码`556a75c10df76b80fa6ff80570ed5221bfa57bca`已推送main/openstock-kreeper/codex分支且三个CI成功；canonical设计系统`6af6fee`已推送，含黑卡原生工厂、Vue/React适配器及稳定点阵工具。Web `openstock-openstock:golden-556a75c`，OCI manifest `sha256:eb72cd196b78803c9681bee06eaca2536956a0a7d9aebe72d8e4008310c5a146`、config `sha256:0dc7fa1b9476954c3f8be1735743ad1d2cd894c88496e60fc24fa84ca9540a37`。Console当前`console-20261102-openstock-golden-a`，从实际marketing-week-dates-a派生；1224manifest、1191项Host/其他应用原字节保留，Host0367fa5仅重定位bootstrap，保留并行AI及营销更新。仅替换OpenStock Web，12容器healthy，其余11容器/三服务/.env/Mongo正式挂载保持，Adapter未替换。

323应用测试/4跳过、32Adapter、类型/定向lint、113TSX140locator零缺口、445文件干净源码及Next49路由/MFE构建通过。86公网完整响应/资源、8大字体前1024字节range与服务端完整摘要通过。双入口真实登录只读确认单卡、余额放大/提亮及1280px无横溢；截图在本机忽略目录`work/golden-release-20261102/`。本地360/390px合成完整，Vue212帧/React217帧内容变高的点阵中心误差0；线上手机视口覆盖未生效，未把桌面截图当手机验收，未新增生产点阵逐帧采样。共享82项测试/类型/构建与公共CSS保序基线通过；全量青舟来源/模板及既有规范hash漂移保持，不刷新无关摘要冒充全量成功。

恢复点OpenStock20261102T091345Z（Mongo dryRun）、Console20261102T091351Z；当前加marketing-week-dates-a/sub2api-v0219-a/marketing-stock-transfer-a三完整回滚。4893manifest/583递归引用/466兼容文件核对后seal/apply精确清2路径及2旧Web tag；Web保留091424Z/185508Z/171206Z，Adapter原集合保持。清理后重验健康、挂载、Mongo、400天TTL及A/HK报价。445文件源码/完整Console/11恢复材料和2清单/独立Web镜像10层已在私有异机`~/.local/share/oci-recovery/20261102-openstock-golden/`验证，0700/0600、未另加密、未完整启动恢复演练。无真实金融、偏好或密钥写入；未新增物理触摸/OS低动态/其他引擎验收。证据见[本批回执](../.llm-wiki/guides/golden-card-release-20261102.json)。下方为历史批次事实。

## 导航去重与资产子页图形（2026-11-02，已发布）

移除独立站已打开页面标签栏和资产三页重复路由切换，仅由侧边栏导航；64px顶栏保留上下文、搜索与账户操作，正文占剩余高度。资产数据/股票行情/个人设置分别补GaugeWithNeedle/ChartLineUptrendXyaxisCircle/Gearshape真实SF Regular默认/Fill，独立站与Console同一16px槽，选中才Fill。实现归[前端设计](../.llm-wiki/guides/frontend-design.md)，模块仍归个人组合。

Web/MFE源码 `f02da14fc89c83b3a518683ac7cc0c3315033213` 已推送main/openstock-kreeper/codex分支且三CI成功；Host `0367fa5229f7d6679ecd7285fe6383e8557749a7` 已推送main/codex分支。Web `openstock-openstock:pages-f02da14`，OCI manifest `sha256:749f86766cba40503bd954df9409494b24ca375fde68b72b4916ff61c592342a`、config `sha256:0222ea97adbcb7e4440254166ce50b3a762dfd5d19beabd7eadaba75b2bc8e08`；Console当前 `console-20261102-openstock-sidebar-a`，previous pages-a。1221manifest/1151其他应用文件原字节通过；12容器healthy，其余11容器、三服务、.env和正式挂载保持，Adapter未替换。

文档24页/151内部链接、320应用/4跳过、32Adapter、49Host、类型/定向lint/112TSX138locator零缺口、干净Next/MFE/Host构建通过；86公网完整响应/资源、8大字体前1024字节range及全部服务端摘要通过。真实双入口确认导航移除和三子项选中图形，独立站正文top64px；360/390px本地无横溢，手机菜单路由关闭抽屉通过。A/HK报价、Mongo及400天TTL通过；不写真实金融/偏好/密钥，未新增物理触摸/OS低动态/其他引擎验收。

恢复点OpenStock `20261101T185426Z`（Mongo dryRun）、Console `20261101T185433Z`；当前加pages-a/assets-b/assets-a三完整回滚，Web保留185508Z/171206Z/142320Z，Adapter原三份保持。4882manifest、579递归引用与451兼容文件核对，seal/apply精确清2路径/2旧tag，后重验运行/挂载/报价。435源码/完整Console/11恢复材料和2清单/独立Web镜像在私有异机 `~/.local/share/oci-recovery/20261102-openstock-sidebar/` 核对，0700/0600、未另加密、未完整启动恢复演练。废弃TabBar服务器源码核对旧摘要后定向移除，原源码归档保留。详见[本批回执](../.llm-wiki/guides/sidebar-navigation-release-20261102.json)。下方为历史快照。

## 资产页面分区与规范图表（2026-11-02，已发布）

按用户更正拆分三个真实路由：资产数据保留总额、占比、总额/分类历史和现金；股票行情包含涨跌面板、持仓价值变化、自定义股票及币安余额；个人设置迁入资产子菜单，右上角仅保留身份和退出。独立站旧profile跳转新地址，Console保留兼容；我的资产紧随总览，SF GridCircle配对替换总览图形。业务归[个人组合](../.llm-wiki/modules/personal-portfolio.md)，ECharts、Roboto、AntV配色、复选框与提示间距归[前端设计](../.llm-wiki/guides/frontend-design.md)。

Web/MFE源码 `132e1ab142ae99067b79ee963ad672bff2ecdc99` 已推送main/openstock-kreeper/codex分支，三CI成功；Host `032997678b3049bf9ce6182546191815de8444ca` 已推送main/codex分支。Web `openstock-openstock:pages-132e1ab`，OCI manifest `sha256:aaad690d30135430af687b61a5ed73db329834fe101ec853a307626fa1f36387`、config `sha256:e47056157520f3e277453ebf7362ce8f55a255571c63c9e1ae4d2be1750373b2`；Console当前 `console-20261102-openstock-pages-a`，previous assets-b。1221项manifest通过，其他应用1151文件原字节保留。12容器healthy，其余11容器、三服务、.env与Mongo正式挂载保持；Adapter未替换。

文档24页/148内部链接、320应用/4跳过、32Adapter、49Host、类型/定向lint/112TSX142locator零缺口及干净Next/MFE/Host构建通过；360/390px本地三页无文档横溢。86公网完整响应/资源和8大字体前1024字节range、服务端全部摘要通过。真实双入口只读确认菜单、设置与旧地址迁移；Console占比与持仓曲线Canvas绘制成功，Roboto就绪；16px正圆复选框、12px提示间距通过。A/HK生产报价、Mongo和400天TTL通过，清理后155条带覆盖观测记录。历史、现金、个人资料、币安凭据和数据源权限合同保持；未写真实金融数据、偏好或密钥，未新增物理触摸/OS低动态/其他引擎验收。

恢复点OpenStock `20261101T171030Z`（Mongo dryRun）、Console `20261101T171037Z`。当前加assets-b/assets-a/logo-system-a三完整回滚，Web保留171206Z/142320Z/135132Z三tag，Adapter原三份保持；4881manifest、582递归引用与464兼容文件核对，seal/apply精确清2路径与1旧tag，清理后重验运行/挂载/Mongo与报价。私有异机 `~/.local/share/oci-recovery/20261102-openstock-pages/` 保存434文件源码、完整1221文件Console包、11份恢复材料/2清单及独立Web镜像，manifest/config/10层和摘要通过；0700/0600、未另加密、未完整启动恢复演练。详情见[本批回执](../.llm-wiki/guides/portfolio-pages-release-20261102.json)。下方为历史发布快照。

## 现金、资产历史与管理员数据源（2026-11-01，已发布）

新增按用户隔离的手动现金、资产占比、总额/分类与持仓的独立日周月季年历史，以及受信管理员的来源选择和加密凭据管理；现金流、数量或汇率变化不冒充投资收益，缺价按估值覆盖边界比较，历史从启用后实际记录。代码与权限合同归[个人资产](../.llm-wiki/modules/personal-portfolio.md)和[数据源配置](../.llm-wiki/modules/data-source-settings.md)。修复菜单滚动轨道、市场路由色、侧栏2px间距、Visa白标、TradingView按钮/顶层全屏与边缘，canonical设计系统同步相关样式及规范。

Web/MFE最终干净源码 `ff0a81faa17b103a096656dc5e29ec2d1a49dec6` 已推送main/openstock-kreeper且双CI成功；Host `9777b82aab5572f5ad0d61375c496fe7f1206781` 已推送main/codex分支。Web `openstock-openstock:assets-ff0a81f`，OCI manifest `sha256:8fd405e1e6aa580711bad95c035c139f1cdf6880a3de60e391644ad3cde8e00e`、config `sha256:6b7302da54d8315e79c8b9141e697749539fb6d2b2b38d6c435013283d8daf62`；Console当前 `console-20261101-openstock-assets-b`，previous assets-a。1220项manifest通过，Host与OpenStock之外1151文件原字节保留。12容器healthy，其余11容器/三服务/.env/Mongo正式挂载保持，Adapter未替换。

文档24页/143内部链接通过。320应用/4跳过、32Adapter、49Host、类型/定向lint/108TSX138locator零缺口、37Logo重建门禁、干净Next/MFE/Host构建通过；82公网完整响应/资源及8大字体前1024字节range、全部服务端文件摘要和双OIDC验证通过。360/390px本地无文档横溢，实际Shell子项32px高/2px间隔、弹窗顶栏1264px边界和16px轨道、生产Visa44px加载及1248×688原生顶层全屏/Esc焦点恢复通过。真实双入口只读确认资产模块、股票代币名称与后台记录，A/HK生产报价及400天TTL核对；未写真实现金/持仓/偏好/API密钥。真实管理员声明已过期，权限拒绝正确；续期尝试停在Authentik凭据页，待用户重新登录做正向验收。本地管理员保存、加密、脱敏、权限测试通过。

初次assets-a发布后实际缺价账户暴露总额曲线不可用和标签未适配，最终assets-b按相同估值/账户覆盖展示部分估值曲线并补齐名称；两次原始回执分开保留。最终导出脚本曾按归档mode误筛出空源码，候选构建拒绝后改用Git清单核对424文件重导，未激活空包。首次公网大字体整包读取超时，最终完整小资源/页面/API与大字体range分别验证，不宣称所有公网大字体完整下载。设计系统可复用组件类型/合同/构建与审阅后CSS顺序通过；完整来源审计有既有青舟源码/模板漂移，未用刷新hash掩盖。

恢复点OpenStock `20261101T142155Z`（Mongo dryRun）、Console `20261101T142201Z`。当前加assets-a/logo-system-a/logo-fit-a三完整回滚，Web保留142320Z/135132Z/20261031T195704Z三tag，Adapter三原历史保持；4880manifest、561递归引用及464兼容文件核对，seal/apply精确清4路径与2旧tag，后重验运行/挂载/Mongo。普通代码回滚保留数据，新collections由旧版忽略。

私有异机 `/Users/hinaw/.local/share/oci-recovery/20261101-openstock-assets-final/` 保存424文件源码、完整1220文件Console包、11份恢复材料/2清单与独立Web镜像；manifest/config/10层及文件摘要核对，0700/0600、未另加密、未完整启动恢复演练。无分布式调度、多引擎/物理触摸/OS低动态新增验收。详情归[本批回执](../.llm-wiki/guides/assets-release-20261101.json)。下方为历史快照。

## 通用Logo内容适配（2026-11-01，已发布）

按用户确认保留来源，建立circle-v1共享规则和离线可重建输入；内嵌、动态及Console导航统一PNG，移除三张ETF的44/48px缩放特例。37张内嵌中32张原字节保持，含全部既有美股与币种；复杂底保守处理。算法、来源和命令归[前端设计](../.llm-wiki/guides/frontend-design.md)。

源码 `d29bd4754c6f7c798d5eaddafce52ed43e557908` 已推送main/openstock-kreeper，双CI成功；Web `openstock-openstock:logo-system-d29bd47`，OCI manifest `sha256:20ba159ed554864c6dde1beb6deda44c904c7fac7acfb0858fe5d0ded317b2a5`、config `sha256:618c0fca8fcdfdb723384054e525b8d7163cb88542c0dd4c8482f2b131dbc611`。Console当前 `console-20261101-openstock-logo-system-a`，previous logo-fit-a；1220项manifest和1188其他应用文件原字节核对，Host720351d与营销0eb04af保持。仅更新Web和OpenStock MFE，12容器healthy，其余11容器/三服务/.env/Mongo正式挂载保持。

296应用/4跳过、32Adapter、类型/定向lint/104TSX117locator零缺口、37标识重建门禁、干净Next/MFE、候选10项与ETF零越界、真实FMP/jsDelivr栅格化、86公网和双OIDC通过。1280px真实独立站Netflix显示动态PNG，Console华安44px PNG摘要与生成结果一致，16px Apple保持；真实Console LTC接口返回880字节64px PNG。390px合成实际组件无文档横溢，77张图均加载。A/HK生产报价已核对；未改真实自选/持仓/偏好，未新增物理触摸/OS低动态/其他引擎验收。

首次切换漏装Console候选目录，被校验拒绝后自动恢复原版；补齐install并在重启Web前verify后第二次切换成功。沿用同一有效rollback tag，无伪造额外历史；原版数据恢复点与本批原始审计快照保持，详见[本批回执](../.llm-wiki/guides/logo-system-release-20261101.json)。

恢复点OpenStock `20261031T195549Z`（Mongo dryRun）、Console `20261031T195556Z`；Web保留20261031T195704Z/20261031T171421Z/20261030T100313Z，Adapter三份原历史保持。Console保留当前加fit-a/logos-a/market-b三个完整回滚；4880项manifest、562递归引用与464兼容文件核对后seal/apply精确清理，清理后重验运行身份、健康、挂载与Mongo ping，普通代码回滚保留用户数据。

私有异机 `/Users/hinaw/.local/share/oci-recovery/20261101-openstock-logo-system/` 保存397文件源码、完整1220文件Console包、11份恢复材料、两份清单和独立Web镜像，manifest/config/10层、传输及内容摘要核对；0700/0600，未另加密、未完整启动恢复演练。下方为历史发布快照。

## 基金标识比例修正（2026-11-01，已发布）

保留既有Logo来源，修正华安/博时图案trim满铺后圆裁截角、华泰柏瑞贴边；保留前景完整比例与圆形底，通用图片/栅格化使用contain。业务及品牌来源合同归[前端设计](../.llm-wiki/guides/frontend-design.md)。

源码 `ae66ae99bc88da4b687062492e3f3694f6651463` 已推送main/openstock-kreeper；Web `openstock-openstock:logo-fit-ae66ae9`，OCI manifest `sha256:2ccad1a647a54de62859068912e7942597cd02e369093d0ad7896bc878310ada`、config `sha256:6712ec97d5056b09e2b2a0666e5fd64a910f82e26d034340e7f1b13155847dba`。Console当前 `console-20261101-openstock-logo-fit-a`，previous logos-a，1188其他应用文件原字节、1220项manifest通过；Host720351d和营销0eb04af保持。仅替换Web；12容器healthy，其他11容器含Adapter、三服务、.env与Mongo正式挂载保持。

282应用/4跳过、32Adapter、类型/定向lint/104TSX117locator零缺口、干净Next/MFE构建与双CI、10候选/86公网/双OIDC通过。对照全套内嵌标识，华安/博时/华泰柏瑞前景越过圆形安全边界像素均为0；44/36/16px实际组件与390px本地无文档横溢。线上真实独立站及Console只读确认修正图案与contain；未写自选/持仓/偏好，未新增物理触摸、OS低动态或其他引擎验收。

恢复点OpenStock `20261031T171355Z`（Mongo dryRun）、Console `20261031T171402Z`；Web回滚20261031T171421Z/100313Z/091721Z，Adapter三份原历史保持。Console保留当前加logos-a/market-b/market-a三个完整回滚；引用与seal/apply精确清理结果归[本批回执](../.llm-wiki/guides/logo-fit-release-20261101.json)。清理后重验健康、运行身份与Mongo ping，普通代码回滚不覆盖用户数据。

私有异机 `/Users/hinaw/.local/share/oci-recovery/20261101-openstock-logo-fit/` 保存356文件源码、完整1220文件Console包、11文件一致性基线与独立Web镜像，OCI manifest/config/10层及文件摘要核对；0700/0600，未另加密、未完整启动恢复演练。本批回执曾误用上批目录，已分离并从已验证私有归档恢复可用历史元数据；上批三项原始审计快照before.json/before-services.json/source-before.tar.gz缺口已在双方回执注明，旧版本可部署源码、数据恢复点及线上服务保持可用。下方为历史发布快照。

## 沪深公司与ETF标识（2026-10-30，已发布）

补齐默认A股公司及159632/513500/510300/159915管理人标识，加入精确交易所/代码的登录同源解析；独立站和Console共用PNG来源与圆形样式，行情表补共享Logo。实现、来源与未知标识边界归[前端设计](../.llm-wiki/guides/frontend-design.md)和[行情API](../.llm-wiki/apis/market-data.md)。

Web/MFE/服务器源码 `5abd8fc41aacc5351141d19ef19cad7433ca9d89` 已推送main/openstock-kreeper；Web `openstock-openstock:logos-5abd8fc`，OCI manifest `sha256:b2788d6d0f09e98d361b65c3bee9aff97da743ea61bb709fd7e5763dfe8414f2`、config `sha256:cf69e7180ae74bc80ba47c95fd992edd29c39c864fdbb40a92dc1eff8d5c41af`。Console当前 `console-20261030-openstock-logos-a`，previous market-b；Host720351d和营销0eb04af保持，1188其他应用文件原字节、1220项manifest通过。Adapter仍为market-40f6bea，仅替换Web，12容器healthy，其他11容器/三服务/.env/Mongo正式挂载保持。

280应用/4跳过、32Adapter、类型/定向lint/104TSX117locator零缺口、干净Next与MFE构建、双CI、10项候选、86公网资源及双OIDC通过。OCI实网确认浦发/美的/兴业/汇丰及两个ETF来源；线上真实会话只读确认双入口A股表Logo、原生浦发44px动态PNG、Console华安159632管理人PNG与动态Logo API。390px本地表格275/320px内滚且无文档横溢，圆形/零padding保持。未写真实自选/持仓/偏好，未新增物理触摸、OS低动态或其他引擎验收。

恢复点OpenStock `20261030T100247Z`（Mongo dryRun）、Console `20261030T100254Z`；Web回滚20261030T100313Z/091721Z/083809Z，Adapter三份原历史保持。Console保留当前加market-b/market-a/marketing-targets-a三个完整回滚；4880项manifest、573递归引用与466兼容资源核对，seal/apply精确清理2路径与3镜像引用，之后重验运行身份及Mongo ping；详情归[本批回执](../.llm-wiki/guides/logos-release-20261030.json)。普通代码回滚不覆盖用户数据。

私有异机 `/Users/hinaw/.local/share/oci-recovery/20261030-openstock-logos/` 保存356文件源码、完整1220文件Console包、11文件一致性基线与独立Web镜像，OCI manifest/config/10层全部摘要核对；0700/0600，未另加密、未完整启动恢复演练。未知公司/未核验基金管理人仍回退首字，不声明全市场Logo覆盖。下方为历史发布快照。

## 市场识别、检索与来源系统（2026-10-30，已发布）

统一版本化标的合同与双语言身份测试，搜索合并腾讯/东方财富和Nasdaq Trader官方目录；精确身份优先，上市类型/交易所/币种核实，手动持仓保存再次查目录。报价按代码、币种、时间和涨跌一致性校验，按可用快照的新旧及完整度选择整份数据，缺失不补0，失败缓存有界。ETF/QDII、科创/创业板、港股人民币柜台及美股股类已纳入；闭市判断、25标的批量获取和默认NASDAQ:WMT修正避免空价与旧交易所。合同归[行情系统](../.llm-wiki/modules/market-data.md)。

Web与Console MFE干净源码 `d9738e5593672c2fd659c91cb068628e3495acce`；适配器/服务器完整源码 `40f6bead2898f3ec474817a948fe7cda7bb7d17f`，Web相关源码在两提交间逐目录diff确认原字节。Web `openstock-openstock:market-d9738e5`，manifest `sha256:14473dd9eb7366ee8b4c153f54f2a5634c775ae29afacbf3b27430635f1e6b7d`、config `fe70a3a1ba8f`；Adapter `openstock-market-adapter:market-40f6bea`，manifest `sha256:2143191182d7d4fd3ba0919d6992cdd40f634ff3ab14fa66a48b46b17494bb1b`、config `6bbc3dc514bd`。Console `console-20261030-openstock-market-b`，previous market-a；Host720351d与营销0eb04af保持，1188其他应用资源原字节，1220项manifest通过。分支main/openstock-kreeper已推送。

263应用测试/4跳过、32适配器、类型/定向lint/104TSX117locator零缺口、干净Next/MFE/Adapter构建、两提交CI通过。最终候选与生产各109项实网检查通过，覆盖44只证券、10币安Spot交易对和三种日线复权；候选25标的冷启动2.00秒全部通过，先前批量实现预检0.55秒属于不同候选，不混为同一次实测。84公网资源/API、双入口OIDC检查通过。真实会话确认两入口ETF、BRK-B→BRK.B、159632详情名称/交易所/价格/涨跌，以及Console六只金融股票全有数据。未写真实自选/持仓/偏好；没有新增物理触摸、OS低动态或跨引擎验收。

东方财富在OCI网络实测间歇成功/超时，降级结果标记partial；腾讯与官方美股目录可用。免费源不是授权实时流，法定节假日历未接入，不支持的市场/品种不伪装原生覆盖。首轮41项代表样本与短排队未覆盖默认页面全部标的，实际页面暴露问题后扩展109项和25标的并发门禁；生产最终状态以上述完整验收为准。

12容器healthy，仅Web/Adapter替换；其他10容器/三服务/正式挂载/.env保持。最终恢复点OpenStock `20261030T091620Z`（Mongo dryRun）、Console `20261030T091637Z`；普通代码回滚保留用户数据。中间版恢复点083647Z/083705Z及来源/镜像记录也保留。Web回滚091721Z/083809Z/072651Z，Adapter回滚091721Z/083809Z/075058Z；Console保留当前加market-a/marketing-targets-a/menu-a三个完整回滚。4880项manifest、579递归引用和451兼容资源核对后seal/apply精确清理9路径/10旧或候选tag，未删数据库和正式卷。

私有异机 `~/.local/share/oci-recovery/20261030-openstock-market-final/` 保存11文件双恢复点、349文件完整源码、1220文件Console包和独立Web/Adapter镜像；SHA、manifest/config/10层与8层及运行身份核对，0700/0600，未另加密、未演练完整启动恢复。具体保留清单与清理验收归[本批回执](../.llm-wiki/guides/market-system-release-20261030.json)。下方为历史快照。


## QDII-ETF搜索（2026-10-30，已发布）

腾讯将159632纳斯达克ETF华安和513500标普500ETF博时标为QDII-ETF；旧搜索仅认ETF而误过滤，空结果跳过备用且缓存一天。现接受两种ETF类型、保持交易所校验；主源空结果继续东方财富，非空缓存一天，已查询空结果仅默认60秒，全源异常仍503。合同归[行情](../.llm-wiki/modules/market-data.md)。

干净源码 `dc91ac5633490454d39897ef786c3b0d0d2862b2` 已推送main/openstock-kreeper，仅Adapter更新为 `openstock-market-adapter:qdii-dc91ac5`；manifest `sha256:62131645fc6ff6f033f8b63591ceccf3cee81c592a1203720ee9ee73f01d9475`、config `22dacb95ccf7`。Web仍native-menu-d9719be，Console保留并行营销 `console-20261030-marketing-targets-a`（Host720351d/OpenStockMFE93c2796）；旧menu-a指针检查在备份前拒绝，重核后捕获基线继续，没有回退营销更新。

旧代码3项回归失败；修复后16Adapter、195应用/4跳过、类型及干净Adapter构建通过。候选与生产各11项搜索/报价通过，包含两个代码、完整中文名称、纳斯达克关键字和A/HK/US报价；独立站和Console真实会话都搜到两只ETF的正确名称、交易所与类型，未写真实自选/持仓/偏好。14公网页面/API和双入口OIDC通过；未新增移动触摸、低动态或跨引擎验收。

12容器healthy，仅Adapter替换；Web为Mongo一致性备份短暂停写并恢复同容器/镜像，其余10容器身份/镜像/启动/重启、三服务、全部正式挂载与.env保持。OpenStock恢复点 `20261030T075051Z`（Mongo dryRun）；Adapter保留rollback-20261030T075058Z、rollback-20261030T043848Z、rollback-20261030T041343Z；Web与Console保留集合保持。seal/apply仅清理本批暂存和最旧Adapter回滚tag，无数据库/卷删除。

私有异机 `~/.local/share/oci-recovery/20261030-openstock-qdii/` 保存6文件基线、338文件源码及独立Adapter镜像；manifest/config/8层、文件SHA和未变Web恢复镜像核对，0700/0600、未另加密、未演练完整启动恢复。证据见[本批回执](../.llm-wiki/guides/qdii-release-20261030.json)。下方为历史快照。

## 独立站自选股紧凑菜单（2026-10-30，已发布）

独立站股票子项统一普通32px单行菜单、16px正圆Logo与公司名，长名称省略、title保留全称，移除代码第二行；触摸44px命中沿既有token。路由、折叠、原Motion与用户数据保持，合同归[前端设计](../.llm-wiki/guides/frontend-design.md)。

干净源码 `d9719be346a7e7393e1cf82d99d2fdda9fdc1e1e` 已推送main/openstock-kreeper，Web `openstock-openstock:native-menu-d9719be`；OCI manifest `sha256:2a74ae789ca4a2000b0cb2e20ede5f3482ae0c7a9349b9350e50b2dbdf59de5e`、config `9c96fb8612eb`。Console仍menu-a、MFE仍93c2796，Adapter仍change-71f1c3e。仅Web替换；12容器healthy，其余11容器身份/镜像/启动/重启、三服务、全部正式挂载和服务器.env保持。

195项应用/4跳过、12项Adapter、类型/定向lint、104TSX117locator零缺口、干净Next构建、8项候选、65公网页面/API/52个Next静态资源SHA、双入口OIDC及A/HK报价通过。线上真实会话确认Apple单行、32px行/16pxLogo/50%圆/cover/0padding，以及点击折叠和Enter展开；合成桌面与390px抽屉确认长名省略和选股跳转关闭。未写真实自选/持仓/偏好；物理触摸、OS低动态与其他引擎未新增验收。

OpenStock恢复点 `20261030T072643Z`（Mongo dryRun）；Web保留rollback-20261030T072651Z、rollback-20261030T043848Z、rollback-20261030T041343Z；Adapter和Console保留集合保持。seal/apply仅清理本批暂存和最旧Web回滚tag，未删数据或卷；普通代码回滚不覆盖数据库。

私有异机 `~/.local/share/oci-recovery/20261030-openstock-native-menu/` 含6文件基线、337文件源码和独立Web镜像；OCI manifest/config/10层及SHA核对，0700/0600、未另加密、未演练完整启动恢复。证据见[本批回执](../.llm-wiki/guides/native-menu-release-20261030.json)。下方为历史快照。

## Console自选股紧凑菜单（2026-10-30，已发布）

股票子项统一为普通32px菜单行、16px正圆Logo与单行公司名；长名称省略，无代码第二行，原导航/折叠/Motion及移动抽屉保持。仅Console Host与OpenStock MFE静态发布，独立站侧栏及Web/Adapter运行镜像保持。

Console当前 `console-20261030-openstock-menu-a`，previous `console-20261030-openstock-change-a`；干净Host `720351d`、OpenStock MFE `93c2796` 已推送。1151其他应用文件原字节、1220项manifest通过。线上实测Apple行32px、Logo16px/50%/cover/0padding、文字13px/nowrap/ellipsis；当前页点击折叠与Enter展开通过。实际Shell合成桌面/390px抽屉验证长名、点击路由关闭抽屉及侧栏伸缩；未写真实自选/持仓/偏好，未新增物理触摸、OS低动态或其他引擎验收。

195项应用/4跳过、49项Host、12项Adapter、类型/定向lint/干净Host与MFE构建及104TSX117locator零缺口通过，84项公网资源核对。12容器身份/镜像/启动/重启/挂载及三服务/.env保持且healthy。Console恢复点 `20261030T070654Z`；保留当前加change-a/etf-a/circle-a三个完整回滚；4880项manifest、591递归引用及451兼容文件核对后seal/apply仅清理旧details-b完整树与本次暂存，不清理镜像、数据库或正式卷。

私有异机 `~/.local/share/oci-recovery/20261030-openstock-menu/` 含配置/完整旧版恢复点及新版1220文件Console包、169文件Host和336文件MFE源码，SHA与恢复点1222内容文件核对；0700/0600，未另加密，未演练完整启动恢复。后端当前仍为change-71f1c3e。

具体合同归[Console接入](../.llm-wiki/modules/console-microfrontend.md)，证据见[本批回执](../.llm-wiki/guides/menu-release-20261030.json)。下方为历史快照。

## 币安股票标的涨跌（2026-10-30，已发布）

统一资产页对缺失涨跌的EQ_股票补读标的较昨收涨跌，四只美股原先没有现货交易对而显示—。数量/参考单价/估值/热图面积继续使用币安；既有涨跌优先，合约与普通加密资产不混用股票数据。Web原生美股主源未配置、失败或空报价时，新增腾讯Adapter备用，USD/交易所/延迟标识与纽约夏令时成交时间正确映射。合同归[个人组合](../.llm-wiki/modules/personal-portfolio.md)与[行情](../.llm-wiki/modules/market-data.md)。

应用 `71f1c3e34d300df7a33442b273fcfb15231dec66` 已推送main/openstock-kreeper；Web `openstock-openstock:change-71f1c3e`，manifest `sha256:317853f3f92376026ba390b89eec85ee79a915f4bd5f80c9eb4c1d22b0af99d7`、config `80806009e97f`；Adapter `openstock-market-adapter:change-71f1c3e`，manifest `sha256:9ef4aec34d71a42058b4773840b2a61a6b039cb8efd06dc7dcc3d21564216bee`、config `7f805ee14503`。Console `console-20261030-openstock-change-a`，previous `console-20261030-openstock-etf-a`；从真实current派生，宿主及其他应用1188文件原字节，1220项manifest通过。

195项JS/4跳过、12项Adapter、类型/lint、104TSX/117locator零缺口、干净Next ARM64/ESM构建及两条CI通过。合成测试覆盖跨账户去重、币安金额保持、原生涨跌优先、合约隔离、无有效标的报价保持null，以及美股无key/失败/空价备用和冬夏令时。真实Console会话四只EQ股票显示AAPL +1.48%、SPCX −0.92%、GOOGL −12.64%、NVDA −0.80%，红涨绿跌及“标的今日涨跌·延迟”说明正确；两只手动A股0.00%与源一致。独立站AAPL原生报价/涨跌和显示货币换算可见；未写实际自选、持仓或偏好，截图金额已遮盖。84项公网资源/双入口OIDC通过，生产Adapter的US/A/HK、ETF搜索及日线保持。仅桌面真实会话新增验收，不宣称移动端或跨引擎新增验收。

12容器healthy，仅替换Web/Adapter；其他10容器/三服务/.env/Mongo正式挂载保持。恢复点OpenStock `20261030T043812Z`（Mongo dryRun）、Console `20261030T043830Z`。Web保留rollback-20261030T043848Z、rollback-20261030T041343Z、rollback-20261030T034159Z；Adapter保留rollback-20261030T043848Z、rollback-20261030T041343Z、rollback-20261021T160958Z。Console当前加etf-a/circle-a/details-b三份回滚；4880项manifest、594递归引用、475兼容文件核对后seal/apply清理4路径/4tag，再核对健康及挂载。普通代码回滚保留用户记录，不覆盖数据库。

私有异机 `~/.local/share/oci-recovery/20261030-openstock-change/` 保存两份11文件基线、335文件源码、完整1220文件Console包及独立Web/Adapter镜像；OCI index/config/10层与8层及SHA核对、0700/0600、未另加密、未演练完整启动恢复。证据归[本批回执](../.llm-wiki/guides/change-release-20261030.json)。下方为历史快照。

## 沪深ETF搜索与行情（2026-10-30，已发布）

场内ETF搜索、沪深交易所校验、报价/档案/手动持仓识别与ETF日线备用已补齐，合同归[行情模块](../.llm-wiki/modules/market-data.md)。腾讯与东方财富目录返回510300、159915、518880、588000及中文ETF名称；上海5开头、深圳159开头按实际市场取价。搜索保留ETF类型，未纳入LOF/场外联接。

应用源码 `b1557b3d8462b983985ee68e40c5e87fb734fdf9` 已推送main/openstock-kreeper；Web `openstock-openstock:etf-b1557b3`，manifest `sha256:e98520d4e80e3f94a17ad6bb543144fbd5918b1b09ebf2c175c06c4c70cfd535`、config `31198cd84d34`；Adapter `openstock-market-adapter:etf-b1557b3`，manifest `sha256:682905ea40c2c64eaf2224e9c79b8fe3817a10cf25ae9ce217f80a05448cbc31`、config `d5fd33deab35`。Console `console-20261030-openstock-etf-a`，previous `console-20261030-openstock-circle-a`；从真实current派生，宿主及其他应用1188文件原字节，1220项manifest通过。

185项JS/4跳过、10项Adapter专项、类型/定向lint、104TSX/117locator零缺口、干净Next ARM64/ESM构建及两条CI通过。候选与生产Adapter实测六组ETF搜索、四只ETF及A/HK报价、沪深各四条日线通过。真实Console会话中文搜索返回10项沪深ETF、159915代码进入详情并显示原生报价/正确TradingView交易所；独立站518880搜索返回黄金ETF。持仓解析和估值由合成测试验证，未写实际自选/持仓/偏好；当前金额组件沿用既有货币格式，不以原始报价精度等同所有UI位数。84项公网资源及双入口OIDC验证通过，外部财务/概况数据不保证ETF完整覆盖。

12容器healthy，仅替换Web/Adapter，其他10容器/三服务/.env与Mongo正式挂载保持。恢复点OpenStock `20261030T041308Z`（Mongo dryRun）、Console `20261030T041325Z`；普通回滚不覆盖数据库，旧版缺ETF识别时ETF持仓需要支持版本才能估值。Web保留rollback-20261030T041343Z、rollback-20261030T034159Z、rollback-20261030T025313Z；Adapter保留rollback-20261030T041343Z、rollback-20261021T160958Z、rollback-20261012T112923Z。Console当前加circle-a/details-b/marketing-echarts-a三份回滚；4880项manifest、583递归引用及466兼容文件校验后seal/apply清理4路径和3tag，运行重新核对通过。

私有异机 `~/.local/share/oci-recovery/20261030-openstock-etf/` 保存两份11文件基线、334文件源码、完整1220文件Console包及独立Web/Adapter镜像；OCI index/config/10层与8层及文件SHA核对，0700/0600、未另加密、未演练完整启动恢复。证据归[本批回执](../.llm-wiki/guides/etf-release-20261030.json)。下方为历史快照。

## 圆形资产Logo与自选折叠（2026-10-30，已发布）

公司与数字货币Logo统一正圆、零内距、cover填满，侧栏/自选表/详情/Pulse/热图与币安明细保持各自尺寸；网站主K品牌沿原构图。已在自选列表时点击父项整行可收起/展开，从其他页点击仍进入列表并展开，独立箭头始终只切换子菜单；原Motion参数保持。代码合同归[前端设计](../.llm-wiki/guides/frontend-design.md)与[Console接入](../.llm-wiki/modules/console-microfrontend.md)。

干净OpenStock `a3213f14964170a4c55f8d011e6d9ed65a373325`、Host `fdc250c3bc18a8eda2dfd9eb538c8ed8d3051215` 已推送；Web `openstock-openstock:circle-a3213f1`，OCI manifest `sha256:581f6b229d8ee45f5f760c5689ce6ca659bbd16d77979057a7c2f6e8974f19c7`、config `018648069854`；Console `console-20261030-openstock-circle-a`，previous `console-20261030-openstock-details-b`。从真实current派生，其他应用1151文件原字节，1220manifest通过。

181JS/4跳过、49Host/7Adapter、类型/lint/104TSX117locator零缺口、干净Next ARM64/ESM/Host构建及两条CI通过。根测试/类型因work内旧源码被误纳而失败，改在当前干净archive验证，不以旧样本失败判断现行代码。独立站/真实Shell合成桌面与390px验证整行/箭头/Enter；生产13资产图和1侧栏图实测50%正圆/0padding/cover/图片与容器同尺寸，线上当前页重复点击/箭头/Enter均通过。84公网资源/双入口OIDC及A/HK真实报价通过，未写真实持仓或偏好；物理触摸、OS低动态和其他引擎未新增验收。

12容器healthy，仅替换Web，其他11容器/三服务/服务器.env及正式挂载保持；Mongo、Adapter未重建。恢复点OpenStock `20261030T033954Z`（Mongo dryRun）、Console `20261030T034000Z`。Web保留 `rollback-20261030T034159Z`、`rollback-20261030T025313Z`、`rollback-20261029T164015Z`，Adapter当前与三份原历史保持。Console保留当前加details-b/marketing-echarts-a/details-a三个完整回滚，清理与核验归[本批回执](../.llm-wiki/guides/circle-release-20261030.json)。

私有异机 `~/.local/share/oci-recovery/20261030-openstock-circle/` 保存两份11文件基线、332文件源码、完整1220文件Console包和独立Web镜像；OCI index/config/10层及文件SHA核对，0700/0600、未另加密、未演练完整启动恢复。下方为历史快照。

## 导航与资产标识细节（2026-10-30，已发布）

独立站与Console同步自选股子菜单、总览SF图形、行情配色radio、语言下拉及语义通知。企业与常用数字货币Logo优先内嵌，不再依赖缺失行情profile；EQ_股票显示去前缀、核实名称和公司Logo，原ID/数量/币安估值/热图面积不变。实现归[前端设计](../.llm-wiki/guides/frontend-design.md)、[个人组合](../.llm-wiki/modules/personal-portfolio.md)及[Console接入](../.llm-wiki/modules/console-microfrontend.md)。

OpenStock干净源码 `a5606b3e0f31390eca1189f6806bffdf9de5bbd1`，Host `01ae33c87371ab1f5495e9749759698b9b74ae09` 均已推送。Web `openstock-openstock:details-a5606b3`，OCI manifest `sha256:ec749fdc85c20c502048d62fe7d0a117a3b8b6c94df33e4e87d97ca2c0b04a0a`，config `09b44cbb606e`。Console最终 `console-20261030-openstock-details-b`，previous为并行营销版 `console-20261030-marketing-echarts-a`；先发布details-a保留其他应用1151文件，再从已保留本批Host/OpenStock的营销current派生，仅修正Host来源字段，1217非元数据文件原字节，1220项manifest通过。营销源码 `a6052b7` 保持；旧sources.host来源错误已更正，不能沿用ee10604解释本批Host。

181项JS通过/4跳过、7项Adapter、49项Host、TypeScript/定向lint、104TSX/117 locator零缺口，干净Next ARM64/ESM/Host构建与OpenStock两条CI通过。公网84项检查涵盖Host与OpenStock资源，Cloudflare对HTML注入JSD按原资源引用验收，其余资源精确SHA；双入口PKCE/nonce/host-only Cookie/无效码拒绝及A/HK真实报价通过。编译MFE/实际Shell合成持仓验证390px手机抽屉与父菜单跳转、360/768px内滚和桌面；生产真实会话只读确认Apple/SpaceX/Alphabet/NVIDIA、股票/币种Logo、自选层级/AAPL与通知，无账户写入。未新增物理触摸、OS低动态或其他引擎验收。

本批只替换OpenStock Web，12容器healthy；Mongo、Adapter与其他10容器/三服务/.env/正式挂载保持。营销在并行任务中先恢复备份重启、再发布自身新镜像，不能声称其运行身份未变。恢复点OpenStock `20261030T024957Z`（Mongo dryRun）与Console `20261030T025004Z`；普通代码回滚不覆盖数据库。Web三个回滚 `rollback-20261030T025313Z`、`rollback-20261029T164015Z`、`rollback-20261029T144304Z`，Adapter当前与三份原历史保持。Console保留当前加marketing-echarts-a/details-a/currency-b，4880项manifest、581递归引用和464兼容资源核对后seal/apply清理5路径/3重复或退役tag，Mongo ping通过。

私有异机 `~/.local/share/oci-recovery/20261030-openstock-details/` 保存两份11文件基线、331文件源码、最终1220文件完整Console包和独立Web镜像；OCI index/config/10层及摘要核对、0700/0600、未另加密、未演练完整启动恢复。未知公司/LD收据Logo回退首字，缺涨跌保持灰色/—；既有US Finnhub缺key、币安合约访问限制保持。完整证据见[本批回执](../.llm-wiki/guides/details-release-20261030.json)。下方为历史快照。

## 账户显示货币（2026-10-30，已发布）

个人设置新增“显示货币”，支持原币种及30种法币，按账户保存。资产/币安金额、股价、涨跌金额、市值及热力图文字统一参考换算，股数/百分比和估值权重保持。每日参考汇率、失败回退、第三方图表与提醒输入边界由[个人组合](../.llm-wiki/modules/personal-portfolio.md)管理。

当前干净应用源码 `994d94947f5474270d4af0b1eb72387e1c04a205` 已推送main/openstock-kreeper；Web `openstock-openstock:currency-994d949`，OCI manifest `sha256:d9506b864fc045d501866ab5c0a80d27d5b524819fc29ff9a43a65e477f180b4`，config `8a24c20e54eb`。Console当前 `console-20261030-openstock-currency-b`，previous为 `console-20261029-openstock-binance-c`；从该真实current派生，Host及其他应用1188文件原字节，1220项manifest通过。

178项JS测试通过/4跳过、7项Adapter专项、类型/定向lint、102个TSX/114 locator零缺口、ARM64 Next与ESM构建及CI通过。公网46项页面/API/全部OpenStock资源摘要、双入口PKCE/nonce/host-only Cookie/无效码拒绝、A/HK真实报价通过。两端真实会话只读确认设置及货币选项，认证FX接口返回2026-10-29日汇率；未改真实账户偏好。保存/刷新/失败回退与各处金额同步用本地合成持仓验证，390px编译MFE内容375px无页面横溢；生产手机与真实偏好写入不在本次验收范围。

12容器healthy，仅替换Web；其余11容器/三服务/服务器.env与正式挂载保持。发布前恢复点OpenStock `20261029T163950Z`（Mongo dryRun）、Console `20261029T163957Z`；普通代码回滚不覆盖数据库。Web三个回滚为 `rollback-20261029T164015Z`、`rollback-20261029T144304Z`、`rollback-20261029T095939Z`；Adapter原当前及三份历史保持。Console保留当前及binance-c、design-d、zoom-field-b三份回滚；4860项manifest、574项递归静态引用和456项兼容资源核对，清理结果见[本批回执](../.llm-wiki/guides/currency-release-20261030.json)。

私有异机 `~/.local/share/oci-recovery/20261030-openstock-currency/` 保存两份一致性基线、322文件源码、完整1220文件Console包及独立Web镜像；文件摘要与OCI index/config/10层核对，0700/0600、未另加密、未演练完整启动恢复。日参考汇率不等于盘中外汇；既有US Finnhub缺key、币安合约访问限制与依赖审计债务保持。下方为历史批次快照。

## 币安多账户与资金估值（2026-10-29，已发布）

当前应用源码 `9b412ae20ca47aa432db0c6aa8cd97e71806a862` 已推送 main/openstock-kreeper；Web为 `openstock-openstock:binance-9b412ae`，OCI manifest `sha256:af0941e9b643099dc1d610e6638a198475f4fd826e63bc8924345f185d742c27`，config `9fb3ad57f4c7`。Console当前 `console-20261029-openstock-binance-c`，previous回到稳定版 `console-20261029-openstock-design-d`；从真实current顺序派生，Host及其他应用1188文件原字节。账户、分页、负债与估值合同归[个人组合](../.llm-wiki/modules/personal-portfolio.md)。

171项JS测试通过/4跳过、7项Adapter专项、类型/定向lint、100个TSX/111 locator/零缺口、ARM64 Next与ESM构建及CI通过。前序44项完整公网页面/API/资源摘要验证，最终35项接口/资源验证含2个变化资源SHA-256，未变资源复用经相同manifest验证的摘要并检查新URL。双入口PKCE/nonce/host-only Secure Cookie/无效码拒绝通过；两个真实会话均读取现货、资金、活期/定期理财、全仓/逐仓杠杆，资金账户股票类持仓已按币安BTC参考估值换算。两类合约被币安拒绝（访问/IP限制），不声称真实合约持仓已通过；未改API权限、凭据或写入测试持仓。生产1280px桌面无横溢、缺涨跌权益为灰色；手机390px由本地合成fixture验证，生产手机视口未验收。

12容器healthy，仅替换Web；其他11容器、三项服务、服务器.env及Mongo正式挂载保持。恢复点OpenStock `20261029T144033Z`（Mongo dryRun）、Console `20261029T144040Z`；普通代码回退不覆盖数据库。Web保留 `rollback-20261029T144304Z`、`rollback-20261029T095939Z`、`rollback-20261022T164900Z` 三份回滚，Adapter当前及原三份历史保持。Console保留当前加design-d、zoom-field-b、controls-a三份回滚；4840项manifest、569项含递归静态引用及443项外部兼容资源摘要核对，seal/apply仅移除退役/中间候选、本次暂存和重复tag。回执 `/home/ubuntu/oci-recovery/receipts/openstock-binance-20261029/`。

私有异机 `~/.local/share/oci-recovery/20261029-openstock-binance/` 保存两份一致性基线、当前313文件源码、1220文件完整Console包和Web镜像，按文件摘要及OCI index/config/10层核对，0700/0600、未另加密、未演练完整恢复启动。原生US仍缺Finnhub key，期权/组合保证金/Web3及非Simple Earn产品不在当前接入范围。详细验证与限制见[多账户发布回执](../.llm-wiki/guides/binance-release-20261029.json)。下方为历史批次快照。

## 前端与持仓发布（2026-10-29，历史批次）

用户授权“提交发布”。前端、手动持仓/币安统一涨跌面板、账户行情配色、SF图形、Console同款Logo及表格背景交替规则已提交并推送 `main` / `openstock-kreeper`；应用源码 `9dad1f551700d9a8b609920c2a5fcee2dfebf919`。Web镜像 `openstock-openstock:release-9dad1f5`，OCI manifest `sha256:ef8f1daf5e352634af66e05e1b70c04c1755c65bd422d666035b55bb7fafbf4a`，config `16d11dc8aea0`；Console为 `console-20261029-openstock-design-d`，previous为 `console-20261029-marketing-zoom-field-b`。从该真实current派生，仅替换OpenStock，其他应用和Host资源1188文件保持原字节。

验证：159项JS测试通过/4跳过、7项Adapter专项测试、TypeScript、定向ESLint、99文件/110 locator/零缺口、Next ARM64镜像及原生ESM构建和GitHub CI通过。临时容器检查发现新brand/fonts/icon路径被旧middleware拦截，现已精确放行，保护页面仍重定向；公网44项页面/API/资源摘要检查和双入口PKCE、nonce、host-only Secure Cookie、无效code拒绝通过。两端真实Authentik登录成功，资产空态、搜索股票与取消编辑正常；未向真实账户写入测试持仓或偏好，未提供真实币安key，故私人持仓/币安数据及真实保存链路仍未验收。Console390px手机资产页无页面横溢，独立站桌面Logo/白色侧栏/红涨绿跌变量实测通过；本地合成完整持仓与多宽度证据仍见前端指南。A/HK真实Tencent报价返回，US原生报价仍缺Finnhub key，外部TradingView与自有组件验收分开。

仅替换Web；其余11个容器ID/image/StartedAt/restart/正式挂载、三项服务和服务器.env摘要保持，12容器healthy，Mongo与Adapter未重建。发布前恢复点OpenStock `20261029T095853Z`（mongorestore dryRun）、Console `20261029T095900Z`；普通镜像回滚不覆盖现有数据。Web回滚标签 `rollback-20261029T095939Z`、`rollback-20261022T164900Z`、`rollback-20261021T160958Z`；Adapter保留自身当前及三份原有历史，新增重复当前tag已移除。Console当前加zoom-field-b、controls-a、pagination-a三份完整回滚；4820项manifest、580项静态依赖和1172兼容资源摘要核对后，通过seal/apply只移除退役树、候选镜像、重复tag及本次传输/解包目录。回执 `/home/ubuntu/oci-recovery/receipts/openstock-design-20261029/`，全局catalog绑定实际产物与恢复基线。

私有异机副本 `~/.local/share/oci-recovery/20261029-openstock-design/` 包含数据/配置恢复点、当前完整Console包、应用源码包和Web镜像，按OCI index、config、layers与文件SHA-256验证；0700/0600、未另加密、未配置云端定时备份、未做完整启动恢复演练。依赖更新为Next15.5.28、Nodemailer10.3.0、Vitest4.1.12；审计仍有Inngest/Zod3链上的2项high，不以不兼容强制升级伪称清零。完整运行与验证摘要见[发布回执](../.llm-wiki/guides/design-release-20261029.json)。

## 本机服务状态（2026-10-23）

本机27028开发MongoDB已关闭。容器openstock-dev-mongodb在stop后自动移除，原/data/db与/data/configdb两个匿名卷随后均不存在；项目和既有本机恢复目录未找到可确认属于该开发库的备份，未宣称恢复成功。停机前未充分核对自动清理设置；后续必须先检查AutoRemove并备份开发数据。OCI的web、adapter、MongoDB及正式卷未操作。

## 认证基线（2026-10-23，运行产物以页首为准）

用户明确要求删除旧本地账号、只使用新的 Authentik 身份；该指令覆盖下方历史迁移的保留门槛。备份 `/home/ubuntu/oci-recovery/openstock/20261022T163327Z/` 已通过 manifest/hash 与 Mongo restore dry-run；按固定 ID 和 dry-run 摘要定向清理 1 个旧用户、7 条 credential account（含旧测试孤儿）、7 条旧 session 和 3 条旧 watchlist，alerts/Binance 为零，未删库或卷。未开启邮箱隐式关联。新登录仅创建一名 Authentik 用户及一条 issuer+subject 绑定，credential account 为零。

修复提交 `162d33e` 已推送并部署：Better Auth 的 `input:false` 会过滤 provider mapper 返回的 role/exp；改由验证后 raw profile 经请求隔离的 validateUserInfo → 数据库 create/update hooks 写入，保持客户端字段不可写。真实 Console 退出→Authentik→工作台/个人设置已通过，实际账户获得有效 admin claim；个人币安绑定入口可见。普通用户/升降级/客户端伪造覆盖真实 OAuth 回调集成测试，未改动实际 Authentik 组作生产升降级演练。真实 Binance 持仓仍未验收。

Web 运行镜像 `sha256:c43c92381d2f822ff54262b115395e70bc36cf0d0cb2c2a1644a42d3eac0e6a5`，Adapter 保持 `21bfa311ba3f`；仅重建/替换 Web，发布前备份 `/home/ubuntu/oci-recovery/openstock/20261022T164713Z/`。备份期间短暂停应用写入，Mongo 未停止；切换前后其余 11 个容器 ID、image、StartedAt、restart 和 mounts 完全一致，服务器 `.env` SHA-256 不变。旧 Web 保留标签 `rollback-20261022T164900Z`，配合 `rollback-20261021T160958Z`、`rollback-20261012T122038Z` 共三份历史标签；最旧 Web 标签已通过 retention 的 seal/apply 精确移除。无 prune，无数据库覆盖，无其他应用配置修改。

验证：132 项 JS 测试通过/4 跳过、TypeScript、定向 ESLint、7 项 Adapter 测试、Next Docker 构建、双入口 PKCE/nonce/host-only Cookie/无效码拒绝通过。浏览器的一次重登因超过一分钟授权码时效返回 invalid_code，重试后成功；未延长授权码或绕过验签。原生 US 数据仍缺 Finnhub key；构建时依赖审计报 2 个 moderate 生产项，不再沿用旧的 0 advisory 结论。本次不变更依赖。

## 当前发布与恢复合同（2026-10-22）

本节维护恢复与保留合同；当前认证与运行产物见页首。下方历史发布段落只解释技术来由，不作为现存备份库存。规则来自[[ai/agent-skills/custom/project-development-workflow/SKILL|项目开发Skill]]，具体入口见[发布、备份与保留合同](../.llm-wiki/guides/operations-retention.md)。当前运行版另计，最多三个回滚；历史误删不追补，随今后的真实发布积累。

- 历史发布源码检查点：`303cf43`；当前认证修复及运行身份以上方认证状态为准。
- 当前运行产物与恢复库存见页首发布节；认证基线镜像仅作为历史证据。
- 验证：认证修复仅重建和替换 Web，Adapter 与 Mongo 未重建；文档收尾不触发应用重建。/sign-in 为实际 Web 健康入口，/api/health 不存在。
- 保留与收尾：web/adapter各保留当前及三个历史tag，按一套发布核对；历史恢复未完整演练，tag数量不等于三次数据库恢复验收。Mongo当前实际凭据和数据保持，旧初始化密码不能覆盖当前配置。
- 数据/配置恢复点：`/home/ubuntu/oci-recovery/openstock/`中的有效manifest；全局`/home/ubuntu/oci-recovery/catalog.json`绑定当前artifact、数据时间点与恢复入口。统一恢复工具和默认只读的精确清理工具在`/usr/local/lib/kreeper-oci-operations/`，源码由Console仓库维护。
- 私有异机材料：运维机`~/.local/share/oci-recovery/20261022/`，包括数据/配置、当前应用镜像、Console发布及营销Git bundle，SHA-256校验；目录0700/文件0600，含秘密、未另加密，禁止公开。没有配置云端定时备份；完整启动恢复演练尚未执行。
- 共享验收：12个容器healthy，清理前后运行身份/正式挂载保持，数据库连通；OCI保留材料经清单收敛。公网HTTP/资源和机测不等于所有登录、业务写入、物理触摸或系统低动态分支均验收。


# 目标与边界

OpenStock 在已有 OCI 主机以 Docker Compose 运行，为个人股票研究提供美股、沪深 A 股与港股报价和搜索。既有 TradingView 图表/财务组件保留；本任务没有自建港股 K 线图、商业行情授权、券商交易或完整财报数据平台。

维护本项目 `/home/ubuntu/openstock` 及用户授权的 `stock.kreeper.cc` DNS/Tunnel 路由。正式数据卷 `openstock_mongo-data`、其他 OCI 项目、其他 Cloudflare Tunnel/DNS 路由和系统网络设置属于保护边界。禁止 `down -v`、volume prune、全局 Docker prune。

# 本地与版本控制

- 项目根目录与源码：`/Users/hinaw/openstock`。
- 临时文件：/Users/hinaw/openstock/work/（忽略提交）；本聊天交付：/Users/hinaw/Documents/Codex/2026-10-12/o-p/outputs/。
- Git：origin=https://github.com/hanyunsushi/openstock.git（私有）；upstream=https://github.com/Open-Dev-Society/OpenStock.git。main 保存验证基线；用户明确指定功能分支 `openstock-kreeper`，覆盖默认 codex/ 前缀规则。验证审查后合并，push 不等于 OCI 发布。原上游基准 d890d910c8746d9794b39520199c6ed6735d2d1e；已补全 178 个上游 commits，仓库不是浅克隆。SHA 相同且无 PR 的旧远端功能分支 `codex/authentik-binance-i18n` 已删除；main、openstock-kreeper 与 upstream 保留。
- OCI 使用源码包同步，没有 `.git`。本机 `.env` 仅用于构建检查；服务器 `.env` 是运行凭据来源，不从本机覆盖。
- agent.md 是指向本文件的本机软链接，不提交；docs/project-context.md 是可提交只读导出，供 clone/CI 使用。更新源后运行 npm run docs:sync；本文件仍是 canonical owner。
- CodeGraph 已初始化并索引 119 个源文件。当前宿主 Node 26 不受 CodeGraph 0.8.0 支持；以 `npx --yes --package=node@22 node /Users/hinaw/.npm-global/bin/codegraph status` 调用 Node 22。当前会话无 CodeGraph MCP，因此 CLI 是结构查询入口。

## 本地迁移与开发启动（2026-10-21）

源码迁至 /Users/hinaw/openstock，181 个非生成文件的内容/软链接清单和 Git 状态迁移前后相同；Git 历史、依赖和本机配置整体保留。私有迁移备份位于 /Users/hinaw/Documents/Codex/2026-10-12/o-p/work/openstock-bootstrap-20261021T150019/，含 Git bundle、未提交补丁和源码配置归档，权限受限，不入 Git。
本地开发与 OCI 生产分离；本次仅迁移和初始化，不发布、不修改 DNS/Tunnel、不清理生产账号。
自有 main 基线 4f8615b3e9ef921d8a8e2c9e6a0b7700edea4b9e 已推送；当前开发分支 `openstock-kreeper`，功能计划见 docs/ROADMAP.md。CI push 触发覆盖 `main`、`codex/**` 与 `openstock-kreeper`，不自动部署；GitHub CI 状态以实际 run 为准。初始化的本地单测/构建、脚本 ESLint 与 Gitleaks 全历史/提交快照扫描通过；初始化与后续发布事实分开记录。
Node 版本见 .nvmrc（22）；组合验证 npm run verify，覆盖单测、类型、前端索引和文档检查。CI 另做无生产密钥构建和 Python 专项测试，不自动发布。开发入口见 docs/DEVELOPMENT.md。
2026-10-21 迁移基线验证：Node 22.23.3 下 103 项 JS 测试通过/4 项跳过，TypeScript、前端索引、生产构建和 diff check 通过；Python 3.11.15 下 7 项 Adapter 测试通过。文档 16 页/48 个内部链接通过。前端索引仍有 85 个既有缺口；本次未修改应用交互，不把旧缺口归为已修复。CI YAML 两个 job 语法通过，actions 固定经 GitHub 核实的 SHA；远端 CI 结果以实际 run 为准。

## Authentik、Binance 与中文化实施状态（2026-10-22）

本地功能分支已加入 Authentik OIDC 唯一登录骨架、ID Token 验证后的 issuer/subject 身份、ID Token group claim 管理员映射、旧密码/注册/社交登录关闭、个人 Binance 只读现货绑定与资产展示、中英文偏好，以及赞助/推广移除。Binance API key/secret 以 AES-256-GCM 加密保存，主密钥 BINANCE_CREDENTIALS_ENCRYPTION_KEY 与 Mongo 数据分开；私有资产查询按当前 session userId 限定，并返回 no-store。未知或可写 Binance 权限默认拒绝，不提供交易/划转/提现。
代码已更新 OCI，Console 原生 ESM 入口已启用；Authentik 独立应用、精确双回调与管理员 group 映射已配置，Binance 加密主密钥已在服务器生成。未提供真实 Binance 用户 API key，未验收私人持仓。两个公网 OAuth 入口的授权启动、S256 PKCE、nonce、host-only Secure/HttpOnly Cookie 与无效码拒绝已通过，不能视为真实用户登录/管理员验收。
历史登录失败与旧账号保留门槛已由用户的定向清理决定及实测替代；当前登录、角色、清理数量与证据见页首认证状态。

# 开发与验证

- 安装：`npm ci`；开发：`npm run dev`；构建：`npm run build`；生产：`npm start`。
- 测试：`npm test`；类型：`npx tsc --noEmit`；针对改动文件运行 ESLint；格式：`git diff --check`。
- Python 验证：容器内 `python -m unittest -v test_adapter`，测试文件以只读 bind mount 提供。不得在没有 FastAPI 依赖的系统 Python 上把 import 失败当作功能失败。
- 验证：行情部署的 103 个 JS 测试、7 个 Python 专项测试通过，4 个上游测试跳过。域名/依赖更新再次通过 103 个 JS 测试、TypeScript、认证代码 ESLint 和 OCI production build；本轮没有修改 Python provider。当前Web运行Node22.23.4、Next15.5.28、React19.1.9、BetterAuth1.7.7、Mongoose8.24.5、Nodemailer10.3.0；PostCSS/Sharp 以 overrides 使用补丁版本。
- 源码构建不依赖运行中的 MongoDB；`NEXT_PHASE=phase-production-build` 只在构建命令设置，运行时仍连接 MongoDB。

## 前端设计与 Locator

2026-10-29 用户明确授权根据设计系统全面重构前端，覆盖旧的保留上游深色视觉约定，并明确要求功能图形使用 SF Symbols。OpenStock 保持 Next.js / React / Tailwind，采用 Kreeper 第一设计系统的浅色模块层级、字体、表格与交互合同；具体代码入口、分类与项目例外由 [前端设计指南](../.llm-wiki/guides/frontend-design.md) 管理。功能图形现为50个语义映射、80个真实SF Regular默认/Fill原轮廓，保留来源与SHA-256；方向箭头和品牌沿设计系统例外。此前以Ionicons替代功能图形的选择已由用户要求覆盖。Apple图形条款独立于封装代码许可，Apple图形的跨平台发布权尚未确立；用户授权本次部署不替代独立图形条款。

本地源码覆盖工作台、自选、股票详情、资产、个人设置、登录、公开首页/帮助/关于/条款/架构及 Console 共享视图。公开/登录页面的服务端会话读取与身份验证保持在路由层；视觉层不生成生产账户或代替授权。前端迁移已发布至OCI与Console，应用源码与生产验收见页首；合成数据验证仍保留其边界。

本地验证：132项JS测试通过、4项跳过，类型/变更文件ESLint、Next与原生ESM构建通过；前端索引为93个TSX文件、94个locator、零缺口。全量迁移阶段的66组独立站和27组嵌入布局与后续动效/细节快照分开记录，不将此前图形视为当前SF验收。预览身份和原生行情/资产为合成数据；TradingView为外部iframe，不代表生产SSO或私人持仓验收。

本地细节与动效补齐：引入固定 framer-motion14.3.0，覆盖侧栏共享面/折叠错峰、跟随滑块/标签底线、请求就绪后的页面揭示、数字递增、刷新旋转、FAQ、搜索/确认弹窗、图表加载重试和同iframe全屏。取消/卸载、手机菜单与搜索焦点回归有独立检查；新增六宽度24组原生页面及三宽度9组编译嵌入布局无溢出/残留遮罩。减少动态React分支使用本地模拟media验证，CSS媒体规则已核对，未修改系统设置或替代物理系统开关验收。动效来源、精确时序、请求/第三方边界与证据归前端指南。相关实现已随页首版本发布，逐帧与低动态证据仍属于本地验证。

前端细节的本地源码包含统一顶栏资源/语言/账户菜单、SF图形、原生分组行情表和真实图表时间范围；分组使用“切换路由”的圆角滑块外观，时间选择器保持16px/12px内距，表格有18px外圆角与12px内缩线。侧栏根Motion独占宽度动画，文字在同一variants树错峰，footer仅保留完整折叠按钮；手机执行关闭菜单与焦点回归。普通/强调按钮按300ms灰色/蓝色提亮合同悬浮，强调外圈1px→2px且命中盒不移动。当前合同复核覆盖五宽度工作台、四宽度编译Console、390px自选/公开架构页、实际分组和3M参数、SF菜单与卸载清理、侧栏展开逐帧和反向切换；证据在work/design-review/contracts-20261029/。此前缺价/失败与供应商切换验证保留其本地边界；US原生报价仍依赖服务端Finnhub key，不以布局样本推断生产数据覆盖。

字体自托管于 public/fonts，保留 OFL 原文；构建不再从 Google Fonts 获取字体。前端交互修改需维护 data-testid 并运行 node scripts/index-frontend.mjs；生成目录不提交。验证入口与供应商、真实 SSO/私人 Binance 持仓验收边界见 [验证指南](../.llm-wiki/guides/testing.md)。

搜索弹窗的本地修正使用内缩圆角填写框与独立关闭区，结果按公司名/完整代码与市场类型分层，保留cmdk键盘待选、真实请求与Radix焦点约束。1167/768/390/360px及390×300短视口验证无页面横向溢出，方向键/Enter、查询/空结果、Escape/关闭焦点回归通过；编译Console的1167/390/360px布局与portal隔离/卸载清理通过。布局与键盘证据来自本地合成搜索；生产真实搜索另有页首验收，未验收物理触摸设备。组件尺寸与样式所有权见前端设计指南。

个人资产扩展（已发布）：用户可搜索并保存股票与持仓股数，统一展示手动股票和币安现货；金额与热力图面积由服务端报价、实际币种和参考汇率计算。全站自有行情默认红涨绿跌，个人设置按账户保存反向习惯，错误/成功状态色独立；TradingView固定调色板组件仍受供应商限制。主Logo与圆形favicon和Console资源逐字节一致，自选股票使用公司Logo及首字回退。数据模型、估值、刷新与接口权限归[个人组合](../.llm-wiki/modules/personal-portfolio.md)，品牌来源归前端指南。

该扩展149项JS测试通过、4项跳过，TypeScript、定向ESLint与Next/原生ESM构建通过；前端索引99个TSX文件、110个locator、零缺口。独立站和编译Console分别在1440/768/390/360px无文档横向溢出，宽表保留内部滚动；小数股添加、编辑金额更新、刷新持久、取消移除、手机键盘选择/非法股数和配色保存恢复已用合成fixture验证。Console只修改应用色变量，宿主哨兵/HTML保持，卸载后scope与dialog归零。汇率公共入口实测可返回USD/CNY/HKD与日期；合成资产金额、mock API/数据库测试不代表真实SSO、正式数据库写入或私人Binance持仓验收。源码已提交部署；OCI正式数据与卷的保护和生产验收范围见页首。

侧栏配色按设计系统合同修正：白色壳层、中性hover/selected、正文选中文字与蓝色功能图标，品牌区和主顶栏共用玻璃材质/底线；收起40px品牌和导航/footer中线一致。1167px桌面与390px手机抽屉、展开/收起、键盘焦点和导航关闭已本地验证；原生ESM构建、类型、locator与文档检查通过。具体变量、几何与证据归前端指南；该CSS已随页首版本发布，认证接口保持。

用户明确修订表格配色规范：表头不变，数据区按实际白/浅灰承载背景交替。canonical规范和示范、OpenStock源码与本地验证已同步，具体配色token及证据由前端指南维护。该合同已随OpenStock和Console资产发布；没有迁移其他消费应用。

# 部署与运行

## 环境和同步关系

- OCI：`ubuntu@140.245.43.76`，ARM64，运行目录 `/home/ubuntu/openstock`，Compose 项目名 `openstock`。
- Web：`127.0.0.1:3010 → 3000`；适配器：Docker 内网 `http://market-adapter:8000`；MongoDB：仅宿主 loopback `27017`。
- 三个容器健康：`openstock-openstock-1`、`openstock-market-adapter-1`、`openstock-mongodb`。
- 环境模板：`config.env.example`，服务端 Finnhub key 使用 `FINNHUB_API_KEYS`。当前服务器未配置 Finnhub key。
- `NEXT_PUBLIC_OPENSTOCK_DATA_MODE=cached` 是构建时参数；改为 `realtime` 必须重建 Web 镜像。A/HK 适配器报价缓存 60 秒，中文搜索目录缓存一天；刷新频率不等于交易所授权实时数据。
- 公开入口：[stock.kreeper.cc](https://stock.kreeper.cc)，BETTER_AUTH_URL=`https://stock.kreeper.cc`。Cloudflare Proxied CNAME 指向 `ded82380-e4c1-4597-a34e-11b25b42e2eb.cfargotunnel.com`。
- OCI Tunnel `sub2api-oci` 的有效配置来自 Cloudflare 远端（version 8）；新增 hostname `stock.kreeper.cc` → `http://127.0.0.1:3010`，原有八条 ingress 原样保留。服务器 `/etc/cloudflared/config.yml` 也保留股票路由，但会被远端配置覆盖，不是生产路由唯一来源。当前为官方 Cloudflare 直接入口，没有新增 SaaS/优选 CNAME。

## 发布、健康检查与回滚

### 当前 SSO / Console 发布（2026-10-22）

应用入口 `https://stock.kreeper.cc`；Console 入口 `https://console.kreeper.cc/openstock/dashboard`。Console 当前激活 `console-20261022-openstock-a`，previous 为 `console-20261021-authentik-d`；激活前核对 current 未变化。版本包安装到 `/srv/kreeper-console/releases/`，采用原子 symlink 激活；Kreeproxy、Kreepai、marketing、authentik 四个子应用产物逐字节复用 d 版本，Host 与 OpenStock 是构建时的 dirty-source 快照，后续本地并发修改不代表已发布。

正式网关只增加 loopback `3010` upstream、`/api/openstock/` 路由及回调 query 日志抑制；保留其他路由。因 Nginx 为单文件 bind mount，校验实时原配置 SHA 后原 inode 写入，`nginx -t` 通过后只 reload `kreeper-console`。源配置备份 `/home/ubuntu/openstock-backups/gateway-before-openstock-20261022.conf`。版本 ESM/CSS 为 200/immutable，HTML 为 no-store，缺失版本资源为 404；匿名 bootstrap 为 200 且没有私有身份/菜单。

发布前回滚集：`/home/ubuntu/openstock-backups/20261021T160958Z-sso-console/`，含源码配置、Mongo 一致性 archive、Authentik PostgreSQL dump、保护容器 inventory。镜像标签 `openstock-openstock:rollback-20261021T160958Z`、`openstock-market-adapter:rollback-20261021T160958Z`；旧源码树 `/home/ubuntu/openstock-backups/source-before-20261022`。备份在同机，权限受限，不等于异地灾备。

仅构建/更新 `openstock`、`market-adapter`；三个 OpenStock 容器健康。对照发布前 inventory，其他 10 个受保护容器的 ID、镜像、启动时间、重启数与按目标路径排序后的 mounts 全部不变，Mongo 正式卷保留。磁盘发布后剩余约 15G/85% 使用率；没有 prune。健康检查用 `node:http` 指定配置 Host；Node fetch 的 Host 不能用于此严格 Host 检查，不能通过放宽 host 白名单解决。

本地 JS 单测 131 通过/4 跳过、TypeScript、Next/MFE 构建、Adapter 7 项专项测试通过；Console 当前工作树 42 项测试和类型检查通过。构建验证与生产真实 SSO/私人账户验收边界分别记录。

Authentik 应用 slug/client ID 为 `openstock`、Provider 9、confidential，issuer `https://oidc.kreeper.cc/application/o/openstock/`；严格登记独立站 `/api/auth/callback/authentik` 与 Console `/api/openstock/auth/callback/authentik`。openid/profile/email scope 的 profile mapping 包含实际管理员的 `authentik Admins` group。创建事务核对其他 Providers/Applications/Users/Groups 摘要未变化；独立 secret 只经服务器私有临时文件写入 `.env`，中转文件已删除。

两个入口使用精确 Host、固定 baseURL/basePath 和独立 host-only Cookie；不设置父域共享 Domain。保留 authentik 的真实 email_verified 状态，不按邮箱关联。Console 的实际 SSO/管理员/退出与旧账户清理见页首认证状态。

发布前保留源配置包、active 镜像标签与运行记录。构建 `docker compose -p openstock build market-adapter openstock`，更新 `docker compose -p openstock up -d --no-deps --wait --wait-timeout 120 market-adapter openstock`，不重建 MongoDB。

回滚材料：`/home/ubuntu/openstock-backups/20261012T111759Z/config-source.tar.gz` 与 `images.txt`；镜像 `openstock-openstock:rollback-20261012T111759Z`、`openstock-market-adapter:rollback-20261012T111759Z`。适配器另有 `rollback-20261012T112923Z`。Mongo root 密码已在数据库内旋转并验证，新运行 `.env` 同步为随机凭据；旧容器初始化环境值不用于运行认证。回滚时恢复源码/Compose，但必须保留当前 `.env` 的 MONGODB_URI 和 MONGODB_ROOT_PASSWORD，不恢复旧密码；再将指定回滚镜像 tag 到当前应用名，以 `up --no-deps --wait` 恢复两个应用；数据库卷不随回滚替换。

2026-10-22 发布时的镜像身份如下；当前运行身份见页首，以 `docker inspect` 的 `.Image` 为准：
- Web：`sha256:596b473381f072fbf7db477b4544fe6f25ee163a26a42fd93ec976915578559a`。
- Adapter：`sha256:21bfa311ba3f185666b5bf6baefad7f707f29fdb565df6ba226dbad7497dd733`。
- MongoDB：`sha256:1f995ad6fdb93244a1addab1b58f934a0bc2f5643c38e02f5e9d7f0c7d227a7b`，正式卷 `openstock_mongo-data`。

运行验证覆盖临时测试账号注册、带 cookie 的 A/HK dashboard、股票详情、Web `/api/quotes`、内部报价与中文搜索、A 股日线。公网域名另验证 TLS/SNI、静态资源、注册、退出再密码登录、升级前测试账号密码兼容、Secure/HttpOnly session Cookie、匿名行情 401；测试用户/账户/会话已定向清除。原 www/ai/oidc 公网入口回归均 200。
报价样本在 2026-10-12 收盘后获取：贵州茅台 1288 CNY、平安银行 11.73 CNY、腾讯控股 425.8 HKD；这些仅是该次验证快照。
当前运行数据源：A/HK 最新价由腾讯返回，A 股 AKShare 东方财富作为备用；BaoStock 在 OCI 的 TCP 10030 连接超时，日线自动转 AKShare 腾讯，四条历史记录通过验证；AKShare 东方财富为第三源。
2026-10-22 发布后重新验证 A/HK 真实报价、腾讯中文搜索与 2026-10-15 至 2026-10-21 五条 A 股日线（akshare/tencent），Binance public BTCUSDT 为 200 且有价格。服务器仍无 Finnhub key，不能把 TradingView 美股组件可见当原生 US 报价可用；没有真实 Binance 用户 key，不能声称持仓已联调。

## 访问与凭据

公开访问 [https://stock.kreeper.cc](https://stock.kreeper.cc) 或 Console 股票入口，仅允许 Authentik 登录；本地注册/密码登录关闭。内部 origin 仍为 `127.0.0.1:3010`，数据库/Adapter 未映射公网。认证使用 host-only HTTPS secure cookie，HTTP SSH 转发只适用于内部页面/健康诊断，登录应通过公开 HTTPS Origin。
真实 key、密码、cookie、JWT 不进入文档/Git。Mongo root 凭据必须与已初始化的库一致；修改 `MONGO_INITDB_ROOT_PASSWORD` 不会更改已有数据库用户密码，旋转需先一致性备份并执行数据库用户密码变更。

# 灾备与错误模式

## 灾备

源代码同步到私有 GitHub，不包含 .env、生产凭据和数据库，不能当完整灾备。服务器保留源码配置回滚包和镜像标签，当前私有异机数据库副本见本页当前合同；尚未执行完整启动恢复演练。Mongo 数据灾备应使用 `mongodump --archive` 的一致性导出，不能复制运行中的 `/data/db`；备份要包含数据库导出、`.env` 和 Compose 定义，凭据归档须私有且加密。当前配置包属于同机回滚点，不等于异地灾备。
镜像清理按发布保留合同执行 seal、复核和 apply；当前保留集合见页首，不执行 Docker prune。Dockerfile 中 `npm prune --omit=dev` 只移除镜像运行文件树的开发依赖，不清理 Docker 卷或缓存。未来清理保留 active 和最多三份可用回滚集，禁止清理正式卷。

## Durable Incident Patterns

- AKShare 全市场分页接口被 Eastmoney 主动断连：避免为单股报价/搜索下载整市场；腾讯按股快照 + AKShare 单股备用，搜索使用腾讯 smartbox 主源与 Eastmoney suggest 备用目录。
- BaoStock TCP 10030 无法连接：三秒 TCP 预检查、独立进程总超时和 AKShare 腾讯/东方财富日线备用；子进程终止后会关闭阻塞 socket。
- 容器 health 只证明进程能响应，不能证明供应商在线；必须验证代表性 `/quote`、`/search` 与 `/history`。
- 财务市值单位：Adapter 为货币基本单位，Finnhub profile 为百万单位；转换在 profile adapter 边界处理，避免页面再乘百万。
- `NEXT_PUBLIC_*` 设置在镜像构建时固化；只改 `.env` 重启不改变客户端刷新模式。

## 域名发布回滚与证据

依赖更新前源码/配置包：`/home/ubuntu/openstock-backups/20261012T122038Z-dependencies/source-config.tar.gz`，Web 回滚镜像 `openstock-openstock:rollback-20261012T122038Z`。
认证更新前 MongoDB 一致性导出：`/home/ubuntu/openstock-backups/20261012T122204Z-mongo-pre-auth-upgrade.archive.gz`。归档包含当时的专用兼容性测试账号，不在运行库留存测试身份；不是异地备份。
域名配置回滚目录：`/home/ubuntu/openstock-backups/20261012T122708Z-public-domain/`，保存旧 `.env`、本地 Tunnel 配置、Cloudflare 远端 version 7/8 备份和 stock DNS 创建前/后记录。原 stock DNS 不存在；撤销时只删除本次 DNS record 并移除 stock ingress，保留其他路由。认证地址回滚到旧 `.env`，数据库凭据仍用当前值。

关键故障：本地 ingress validate / rule 成功，公网仍 404 时检查 `cloudflared` 日志的 `Updated to new configuration` 和远端配置版本。此次 version 7 覆盖了本地新路由；通过 Cloudflare API保留旧 ingress并追加 stock，version 8 热更新生效。

# 人工决定与待确认

## 后续功能授权与边界

用户要求个人设置可自行绑定币安账户，资产按登录用户隔离；默认只读，不实现下单、划转和提现。Authentik 为唯一登录入口，管理员从已验证 ID Token claim/group 映射，移除本地密码、注册和其他登录。用户于 2026-10-23 明确要求删除旧身份并仅用新的 Authentik 登录；已备份、dry-run、按固定 ID 清理，禁止删卷或其他服务用户。
本地分支已实现 OIDC 验证、issuer+subject 身份、禁止邮箱隐式关联、基于已验证 ID Token group claim 的管理员映射和 token-exp 授权期限；认证端点在缺少 issuer/discovery/client 配置时关闭。币安凭据在服务端 AES-256-GCM 加密，密钥与 Mongo 分开；余额读取按当前 session userId 查询并 no-store；未知或可写 API 权限拒绝，不提供交易/划转/提现。
应用主要可控界面已有简体中文/英文 cookie 偏好；TradingView 支持 locale 的 widgets 跟随语言。赞助/广告内容与不活跃用户营销触达任务已移除，LICENSE、版权和必要署名保留。
真实 Console SSO/管理员/退出及旧身份清理以页首认证状态为准；真实用户 Binance key 尚未联调。邮箱隐式关联保持关闭。
当前发布与保护证据由“当前 SSO / Console 发布”章节维护；不把原生 ESM 资源/授权入口可用误称全链路成功。没有修改 Tunnel/DNS 或其他业务服务。


用户授权在现有 OCI 上以 Docker 部署，并配置 US Finnhub / HK 免费行情 / A 股 AKShare + BaoStock 方案。用户明确指定公开域名 `stock.kreeper.cc`。保留上游 UI、独立 Compose 和内部 loopback origin 是本任务实现选择。

待确认：Finnhub API Key。邮件/定时价格提醒依赖 SMTP/Inngest，尚未配置；A/HK 价格提醒仍由上游功能范围限制，未扩展。
2026-10-12 公开入口启用前完成依赖修复，当时本地及运行镜像 `npm audit --omit=dev` 均为 0 个 advisory；当前审计结果见页首。完整开发依赖审计仍有 6 个 high 聚合项，属于 ESLint/brace pattern 构建工具链；生产镜像已移除 dev 文件树。0 advisory 仅指本次 npm 已知漏洞扫描，不能推断未来或所有安全问题。

# 代码知识入口

[LLM Wiki Index](../.llm-wiki/_index.md)

维护依据：[[ai/agent-skills/custom/project-development-workflow/SKILL|project-development-workflow]]、[[ai/agent-skills/custom/llm-wiki/SKILL|llm-wiki]]。
