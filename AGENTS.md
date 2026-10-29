# OpenStock 项目规则

开始任务前读取 `agent.md`；clone 无本机软链接时读取 docs/project-context.md 只读导出。其目标是 Obsidian 中的项目权威文档；`.llm-wiki/_index.md` 保存代码知识入口。

有意义的代码、配置、验证、部署或运行事实变化后，使用 `llm-wiki` 同步权威文档和 Wiki。源码/运行时证据优先，不从构建通过推断生产已更新。

结构查询优先 CodeGraph。当前会话若无 CodeGraph MCP，可用 Node 22 执行 CodeGraph CLI；字面字符串和日志用 `rg`。

OCI 部署使用 `/home/ubuntu/openstock` 和 `docker compose -p openstock`。仅重建/重启 `openstock`、`market-adapter` 应用服务；MongoDB 和正式卷 `openstock_mongo-data` 必须保留。禁止 `down -v`、volume prune 和修改其他项目。域名 `stock.kreeper.cc` 已经用户授权；Tunnel ingress 的生效来源是 Cloudflare 远端配置，改股票路由时保留所有其他 ingress，服务器本地配置需同步但不能当作唯一事实来源。

密钥仅保存在服务器 `.env`，不得写入提交、文档或日志。`NEXT_PUBLIC_OPENSTOCK_DATA_MODE` 是构建时设置；Finnhub key 用服务端 `FINNHUB_API_KEYS`。

前端采用 `kreeper-first-design-system`，修改视觉时先读取该 skill 与受影响专页；保持 React/Next.js、OpenStock 品牌、业务接口和权限边界。功能图标沿用户确认的 SF Symbols 真实默认/Fill 配对，方向箭头与品牌保留专项例外，具体合同见 `.llm-wiki/guides/frontend-design.md`。修改交互控件时补 `data-testid`，运行 `node scripts/index-frontend.mjs` 验证变更控件；旧控件缺口是基线，不在行情部署任务中全量改造。

发布前运行 `npm test`、`npx tsc --noEmit` 和适配器专项单测，保留旧镜像/配置；发布后验证容器健康、认证及 A/HK 行情。公开域名和 Finnhub key 必须来自用户，不自动创建供应商账号或猜测域名。

本地开发根目录 /Users/hinaw/openstock；origin 自有私有仓库，upstream 官方上游。功能在 codex/ 分支开发，验证审查后合并；Git push 不自动部署 OCI。禁止提交 .env、本机软链接、私有备份、生成索引。权威文档更新后运行 npm run docs:sync 和 npm run docs:check。
按 docs/ROADMAP.md 实施币安/Authentik/中文化。币安凭据仅服务端加密存储并按用户隔离；管理员仅从受信 Authentik claim 映射，前端身份字段不可授权。旧账号清理待 SSO/管理员实测后备份、dry-run、定向执行，禁止删卷。移除广告不移除许可证/版权。

<!-- OCI-RETENTION:START -->
## 发布、备份与清理

发布、备份或清理前必须读取`.llm-wiki/guides/operations-retention.md`和agent.md的当前合同。保留当前版及最多三个可用回滚；缺失历史不追补，随发布积累。正式数据/密钥/卷受保护，先dry-run和引用/恢复清单校验再精确清理；不遍历项目根删除、不执行volume prune或down -v。
<!-- OCI-RETENTION:END -->
