<!-- Read-only export from local agent.md; edit canonical authority then npm run docs:sync. -->
---
title: OpenStock 项目权威文档
project_root: /Users/hinaw/openstock
wiki_index: /Users/hinaw/openstock/.llm-wiki/_index.md
updated: 2026-10-21
---

# 目标与边界

OpenStock 在已有 OCI 主机以 Docker Compose 运行，为个人股票研究提供美股、沪深 A 股与港股报价和搜索。既有 TradingView 图表/财务组件保留；本任务没有自建港股 K 线图、商业行情授权、券商交易或完整财报数据平台。

维护本项目 `/home/ubuntu/openstock` 及用户授权的 `stock.kreeper.cc` DNS/Tunnel 路由。正式数据卷 `openstock_mongo-data`、其他 OCI 项目、其他 Cloudflare Tunnel/DNS 路由和系统网络设置属于保护边界。禁止 `down -v`、volume prune、全局 Docker prune。

# 本地与版本控制

- 项目根目录与源码：`/Users/hinaw/openstock`。
- 临时文件：/Users/hinaw/openstock/work/（忽略提交）；本聊天交付：/Users/hinaw/Documents/Codex/2026-10-12/o-p/outputs/。
- Git：origin=https://github.com/hanyunsushi/openstock.git（私有）；upstream=https://github.com/Open-Dev-Society/OpenStock.git。main 保存验证基线，功能在 codex/ 分支开发；验证审查后合并，push 不等于 OCI 发布。原上游基准 d890d910c8746d9794b39520199c6ed6735d2d1e；已补全 178 个上游 commits，仓库不是浅克隆。
- OCI 使用源码包同步，没有 `.git`。本机 `.env` 仅用于构建检查；服务器 `.env` 是运行凭据来源，不从本机覆盖。
- agent.md 是指向本文件的本机软链接，不提交；docs/project-context.md 是可提交只读导出，供 clone/CI 使用。更新源后运行 npm run docs:sync；本文件仍是 canonical owner。
- CodeGraph 已初始化并索引 119 个源文件。当前宿主 Node 26 不受 CodeGraph 0.8.0 支持；以 `npx --yes --package=node@22 node /Users/hinaw/.npm-global/bin/codegraph status` 调用 Node 22。当前会话无 CodeGraph MCP，因此 CLI 是结构查询入口。

## 本地迁移与开发启动（2026-10-21）

源码迁至 /Users/hinaw/openstock，181 个非生成文件的内容/软链接清单和 Git 状态迁移前后相同；Git 历史、依赖和本机配置整体保留。私有迁移备份位于 /Users/hinaw/Documents/Codex/2026-10-12/o-p/work/openstock-bootstrap-20261021T150019/，含 Git bundle、未提交补丁和源码配置归档，权限受限，不入 Git。
本地开发与 OCI 生产分离；本次仅迁移和初始化，不发布、不修改 DNS/Tunnel、不清理生产账号。
自有 main 基线 4f8615b3e9ef921d8a8e2c9e6a0b7700edea4b9e 已推送；开发分支 codex/authentik-binance-i18n，功能计划见 docs/ROADMAP.md。本地单测/构建、脚本 ESLint 与 Gitleaks 全历史/提交快照扫描通过；GitHub CI 状态以实际 run 为准。后续功能与验收归 docs/ROADMAP.md，不从初始化推断已上线。
Node 版本见 .nvmrc（22）；组合验证 npm run verify，覆盖单测、类型、前端索引和文档检查。CI 另做无生产密钥构建和 Python 专项测试，不自动发布。开发入口见 docs/DEVELOPMENT.md。
2026-10-21 迁移基线验证：Node 22.23.3 下 103 项 JS 测试通过/4 项跳过，TypeScript、前端索引、生产构建和 diff check 通过；Python 3.11.15 下 7 项 Adapter 测试通过。文档 16 页/48 个内部链接通过。前端索引仍有 85 个既有缺口；本次未修改应用交互，不把旧缺口归为已修复。CI YAML 两个 job 语法通过，actions 固定经 GitHub 核实的 SHA；远端 CI 结果以实际 run 为准。

# 开发与验证

- 安装：`npm ci`；开发：`npm run dev`；构建：`npm run build`；生产：`npm start`。
- 测试：`npm test`；类型：`npx tsc --noEmit`；针对改动文件运行 ESLint；格式：`git diff --check`。
- Python 验证：容器内 `python -m unittest -v test_adapter`，测试文件以只读 bind mount 提供。不得在没有 FastAPI 依赖的系统 Python 上把 import 失败当作功能失败。
- 验证：行情部署的 103 个 JS 测试、7 个 Python 专项测试通过，4 个上游测试跳过。域名/依赖更新再次通过 103 个 JS 测试、TypeScript、认证代码 ESLint 和 OCI production build；本轮没有修改 Python provider。运行 Node 22.23.3，Next 15.5.27、React 19.1.9、Better Auth 1.7.7、Mongoose 8.24.5、Nodemailer 10.1.0；PostCSS/Sharp 以 overrides 使用补丁版本。
- 源码构建不依赖运行中的 MongoDB；`NEXT_PHASE=phase-production-build` 只在构建命令设置，运行时仍连接 MongoDB。

## 前端设计与 Locator

保持 OpenStock 既有 Next.js / Tailwind 视觉，不引入其他项目主题。
`node scripts/index-frontend.mjs` 生成 `.frontend-index/` 的路由、组件、locator 和缺口索引；当前 67 个 TSX 文件、2 个新增稳定 locator、85 个既有交互缺口。变更控件守门覆盖 `PulseTile` 和 `StockHeader`，未全量改造旧界面。
本任务采用认证 HTTP 页面内容验证，没有浏览器布局、TradingView iframe 或截图证明。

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

发布前保留源配置包、active 镜像标签与运行记录。构建 `docker compose -p openstock build market-adapter openstock`，更新 `docker compose -p openstock up -d --no-deps --wait --wait-timeout 120 market-adapter openstock`，不重建 MongoDB。

回滚材料：`/home/ubuntu/openstock-backups/20261012T111759Z/config-source.tar.gz` 与 `images.txt`；镜像 `openstock-openstock:rollback-20261012T111759Z`、`openstock-market-adapter:rollback-20261012T111759Z`。适配器另有 `rollback-20261012T112923Z`。Mongo root 密码已在数据库内旋转并验证，新运行 `.env` 同步为随机凭据；旧容器初始化环境值不用于运行认证。回滚时恢复源码/Compose，但必须保留当前 `.env` 的 MONGODB_URI 和 MONGODB_ROOT_PASSWORD，不恢复旧密码；再将指定回滚镜像 tag 到当前应用名，以 `up --no-deps --wait` 恢复两个应用；数据库卷不随回滚替换。

active 镜像身份以 `docker inspect` 的 `.Image` 为准：
- Web：`sha256:8804edde1ba4b62541be356fd6119263bb142d31d7c91058bfe07821f32f2b93`。
- Adapter：`sha256:9c43560be73a73d19c78d9bf9cde3cb34205aa65f61ef33ff3c334ff6e013d89`。
- MongoDB：`sha256:1f995ad6fdb93244a1addab1b58f934a0bc2f5643c38e02f5e9d7f0c7d227a7b`，正式卷 `openstock_mongo-data`。

运行验证覆盖临时测试账号注册、带 cookie 的 A/HK dashboard、股票详情、Web `/api/quotes`、内部报价与中文搜索、A 股日线。公网域名另验证 TLS/SNI、静态资源、注册、退出再密码登录、升级前测试账号密码兼容、Secure/HttpOnly session Cookie、匿名行情 401；测试用户/账户/会话已定向清除。原 www/ai/oidc 公网入口回归均 200。
报价样本在 2026-10-12 收盘后获取：贵州茅台 1288 CNY、平安银行 11.73 CNY、腾讯控股 425.8 HKD；这些仅是该次验证快照。
当前运行数据源：A/HK 最新价由腾讯返回，A 股 AKShare 东方财富作为备用；BaoStock 在 OCI 的 TCP 10030 连接超时，日线自动转 AKShare 腾讯，四条历史记录通过验证；AKShare 东方财富为第三源。

## 访问与凭据

公开访问 [https://stock.kreeper.cc](https://stock.kreeper.cc)，可注册个人账号。内部 origin 仍为 `127.0.0.1:3010`，数据库/Adapter 未映射公网。现在认证使用 HTTPS secure cookie，HTTP SSH 转发只适用于内部页面/健康诊断，登录应通过公开 HTTPS Origin。
真实 key、密码、cookie、JWT 不进入文档/Git。Mongo root 凭据必须与已初始化的库一致；修改 `MONGO_INITDB_ROOT_PASSWORD` 不会更改已有数据库用户密码，旋转需先一致性备份并执行数据库用户密码变更。

# 灾备与错误模式

## 灾备

源代码同步到私有 GitHub，不包含 .env、生产凭据和数据库，不能当完整灾备。服务器保留源码配置回滚包和镜像标签，尚无数据库异地备份或恢复演练。Mongo 数据灾备应使用 `mongodump --archive` 的一致性导出，不能复制运行中的 `/data/db`；备份要包含数据库导出、`.env` 和 Compose 定义，凭据归档须私有且加密。当前配置包属于同机回滚点，不等于异地灾备。
镜像清理只做 dry-run 盘点；本任务没有 prune Docker 资源或删除旧镜像。Dockerfile 中 `npm prune --omit=dev` 只移除镜像运行文件树的开发依赖，不清理 Docker 卷或缓存。未来清理保留 active 和最多三份可用回滚集，禁止清理正式卷。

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

用户要求个人设置可自行绑定币安账户，资产按登录用户隔离；默认只读，不实现下单、划转和提现。Authentik 为唯一登录入口，管理员从受信 claims/group 映射，移除本地密码、注册和其他登录。SSO 与管理员验收成功后，备份并定向清理旧 OpenStock 身份，禁止删卷或其他服务用户。
移除赞助/广告不移除 LICENSE、版权和必要来源署名。全应用中英文选项覆盖应用可控界面；外部 TradingView 仅控制受支持 locale，不宣称翻译不可控 iframe。
待核实：Authentik issuer/discovery、client id/secret、回调地址、管理员 group/claim、币安账户范围和用户输入的读取密钥。不能猜角色映射或将所有 SSO 用户设为管理员。本阶段不实施功能。


用户授权在现有 OCI 上以 Docker 部署，并配置 US Finnhub / HK 免费行情 / A 股 AKShare + BaoStock 方案。用户明确指定公开域名 `stock.kreeper.cc`。保留上游 UI、独立 Compose 和内部 loopback origin 是本任务实现选择。

待确认：Finnhub API Key。邮件/定时价格提醒依赖 SMTP/Inngest，尚未配置；A/HK 价格提醒仍由上游功能范围限制，未扩展。
公开入口启用前完成依赖修复；本地及实际运行镜像 `npm audit --omit=dev` 均为 0 个 advisory。完整开发依赖审计仍有 6 个 high 聚合项，属于 ESLint/brace pattern 构建工具链；生产镜像已移除 dev 文件树。0 advisory 仅指本次 npm 已知漏洞扫描，不能推断未来或所有安全问题。

# 代码知识入口

[LLM Wiki Index](../.llm-wiki/_index.md)

维护依据：[[ai/agent-skills/custom/project-development-workflow/SKILL|project-development-workflow]]、[[ai/agent-skills/custom/llm-wiki/SKILL|llm-wiki]]。
