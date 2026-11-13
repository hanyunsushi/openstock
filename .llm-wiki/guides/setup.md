---
title: 开发与配置
updated: 2026-10-21
sources:
  - config.env.example
  - Dockerfile
  - docker-compose.yml
  - lib/better-auth/auth.ts
---
# 开发与配置

本地位于 /Users/hinaw/openstock，Node 22 见 .nvmrc。分支与环境隔离见[开发入口](../../docs/DEVELOPMENT.md)。origin 为自有仓库，upstream 为官方上游；Git push 不自动部署。

复制 `config.env.example` 为 `.env` 并填入自己的数据库/认证凭据。公开部署认证基址为 `https://stock.kreeper.cc`，需与浏览器 Origin 一致。新建数据库 root 密码与 Mongo URI 应一致；已有数据库不能仅改初始化变量。
Authentik 是唯一登录入口。配置完整 discovery URL、精确预期 issuer、client ID/secret 和 admin group claim；回调 URI 为 BETTER_AUTH_URL/api/auth/callback/authentik。真实参数不入库文档。
Console 另配置 `CONSOLE_OPENSTOCK_URL`；其严格回调是 Console origin 的 `/api/openstock/auth/callback/authentik`。不通过父域 Cookie 分享登录；两个入口独立创建会话。网关保留 Host、映射 `/api/openstock/` 到 Next `/api/`，并关闭回调 query access log；详见[微前端模块](../modules/console-microfrontend.md)。
Finnhub key 只填服务端 FINNHUB_API_KEYS；缺少 key 时 US quotes 为 null，A/HK adapter 与 Binance public quote 独立工作。MARKET_DATA_ADAPTER_URL 在 Compose 内默认 market-adapter:8000。
Binance 私人账户可选：在服务器注入随机 32-byte hex BINANCE_CREDENTIALS_ENCRYPTION_KEY；用户使用专用只读 Spot API key。丢失主密钥将无法解密数据库里的凭据，应与数据库分开备份。
镜像使用 Node 22 Alpine 满足 Better Auth / Kysely 的 Node 版本要求；build 提供临时认证环境，仅用于生成构建；运行 auth 读取真实 `.env` 和 Mongo。构建后 `npm prune --omit=dev` 移除生产文件树的开发依赖。无 Mongo/Adapter 的本机 next dev 不能声称集成可用。
NEXT_PUBLIC_OPENSTOCK_DATA_MODE 由 Compose build arg 固化；配置值应与运行 env 一致。

部署、回滚、域名、active 镜像和卷状态只见 [权威文档](../../docs/project-context.md)。

# See Also

- [验证](testing.md)
- [API](../apis/market-data.md)
- [个人组合账户](../modules/personal-portfolio.md)

## SaaS优选路由

正式域名采用DNS-only edge入口；每站custom origin、Host保留、证书续订、切换与回滚顺序由[Console路由指南](/Users/hinaw/console-kreeper/.llm-wiki/guides/cloudflare-optimized-routing.md#独立股票营销与身份入口)统一维护。应用自己的Origin/issuer/callback及权限不跟随回退域名改写；运行身份和验收边界见[项目权威](../../agent.md)。
