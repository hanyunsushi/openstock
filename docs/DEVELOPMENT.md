# OpenStock 开发入口

## 工作区与分支

- 本地源码：/Users/hinaw/openstock；Node 22，见 .nvmrc。
- 自有私有仓库 origin：https://github.com/hanyunsushi/openstock 。官方保留为 upstream，保留 Git 历史、LICENSE 与必要署名。
- main 为验证基线；本项目用户指定功能分支 `openstock-kreeper`，经测试和审查后合并。CI push 触发覆盖 `main`、`codex/**` 和 `openstock-kreeper`；Git push 不自动部署。
- [项目规则](../AGENTS.md) 要求读取本地 agent.md；clone 没有本机软链接时使用[权威只读快照](project-context.md)。
- 修改 Obsidian canonical 后运行 npm run docs:sync 和 npm run docs:check，不把导出当第二个可编辑 owner。

## 本地启动

    cd /Users/hinaw/openstock
    nvm use
    npm ci
    test -f .env || cp config.env.example .env
    # 先配置隔离的本地数据库、Adapter 和认证 Origin，再启动：
    npm run dev -- --hostname 127.0.0.1

预览入口 http://127.0.0.1:3000；本次没有启动常驻开发服务器或数据库。模板里的 mongodb、market-adapter 是 Docker 服务名，宿主 Next 开发不能直接使用：须改为本机隔离服务地址。禁止使用 OCI 生产数据库开发；本地 .env 已存在，不覆盖。
现有 Compose 是生产定义，含固定 Mongo 容器名和端口。本地容器开发须先隔离容器名、项目名、端口、凭据和卷，不直接套用生产实例。
.env、agent.md、.venv、work/、node_modules、.next、.codegraph 和 .frontend-index 不提交。所有真实 token、cookie、私钥、币安凭据和数据库导出禁止入库。

## 验证入口

    npm run verify
    npm run build
    # Python 3.11，安装 market-adapter/requirements.txt 后：
    cd market-adapter
    python -m unittest -v test_adapter

npm run verify 顺序执行 Vitest、TypeScript、前端定位索引和文档检查。首次无数据库构建按 Dockerfile/CI 提供 NEXT_PHASE=phase-production-build 和 build-only 环境；不能用占位环境启动运行服务。
ESLint 针对变更文件执行；完整上游 ESLint 债务不在本次初始化范围，不宣称未执行的全量 lint 通过。

    npx --yes --package=node@22 node /Users/hinaw/.npm-global/bin/codegraph status
    npx --yes --package=node@22 node /Users/hinaw/.npm-global/bin/codegraph sync

结构问题优先 CodeGraph；定位执行 npm run index:build。新增或改动交互须补 data-testid，保持 OpenStock 既有视觉，不混入其他项目主题。

## 生产边界

OCI 位于 /home/ubuntu/openstock，Compose 项目 openstock。Console 使用独立 ESM 构建 `npm run build:microfrontend`；测试 fixture 使用 `scripts/verify-microfrontend.mjs`，真实公网 OIDC 入口可执行 `node scripts/verify-oidc-entry.mjs`（仅验证授权启动与无效码拒绝，不完成真实登录）。生产凭据、镜像、卷、Authentik、Console 发布与回滚以[权威文档](project-context.md)及实时证据为准。后续验收见[开发计划](ROADMAP.md)。
