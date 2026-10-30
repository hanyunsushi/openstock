---
title: 系统结构
updated: 2026-10-30
sources:
  - docker-compose.yml
  - lib/market-adapter.ts
  - market-adapter/app.py
---
# 系统结构

Next.js 15.5.28 / React 19.1.9 提供页面、Server Actions、Authentik OIDC/Better Auth。MongoDB 保存用户、会话、自选股、提醒及每用户 AES-GCM 加密的 Binance 只读凭据；FastAPI 仅在 Compose 内网提供 A/HK 与美股备用快照。TradingView iframe 独立拉取图表/财务，不经过行情 Adapter。管理员权限由已验证 ID Token 的 group claim 映射，并受 token expiry 限制。

```mermaid
flowchart LR
  Browser --> Next[OpenStock Next.js]
  Next --> Mongo[MongoDB]
  Next --> Finnhub[US Finnhub server key]
  Next --> Adapter[US/CN/HK FastAPI]
  Next --> Binance[Binance public and user-scoped signed API]
  Browser --> Authentik[Authentik OIDC]
  Authentik --> Next
  Adapter --> Tencent[腾讯单股报价]
  Adapter --> AK[AKShare 东方财富]
  Adapter --> Bao[BaoStock 日线]
  Browser --> TV[TradingView embeds]
```

统一报价路由在 `getQuote` / `getLiveQuotes`；US Finnhub key 只从 `FINNHUB_API_KEYS` 读取。私人 Binance 余额按 session userId 查询且不缓存；公共 Binance quote 可走行情缓存。US 备用行情通过 Adapter 腾讯快照读取；Python 不持有 Finnhub 或 Binance 用户凭据。

同一组 `components/views/` 同时驱动 Next 独立站和 Console 的 Vite 原生 ESM 入口；业务 UI 不经 iframe 代理。Console 提供 Shell/路由，Next 保留认证与数据授权，详见[Console 接入](../modules/console-microfrontend.md)。

# See Also

- [数据流](data-flow.md)
- [目录](directory-structure.md)
- [索引](../_index.md)
