---
title: 系统结构
updated: 2026-10-12
sources:
  - docker-compose.yml
  - lib/market-adapter.ts
  - market-adapter/app.py
---
# 系统结构

Next.js 15.5.27 / React 19.1.9 提供页面、Server Actions、Better Auth 和登录保护的报价 API。MongoDB 保存账号/会话、自选股、提醒；FastAPI 仅在 Compose 内网提供 A/HK 数据。TradingView iframe 独立拉取图表/财务，不经过行情 Adapter。

```mermaid
flowchart LR
  Browser --> Next[OpenStock Next.js]
  Next --> Mongo[MongoDB]
  Next --> Finnhub[US Finnhub]
  Next --> Adapter[CN/HK FastAPI]
  Adapter --> Tencent[腾讯单股报价]
  Adapter --> AK[AKShare 东方财富]
  Adapter --> Bao[BaoStock 日线]
  Browser --> TV[TradingView embeds]
```

统一返回形状在 TS `AdapterQuote`，统一报价路由在 `getQuote` / `getLiveQuotes`。Finnhub 保留已有队列/缓存/Key 轮换；Python 不持有 US key。

# See Also

- [数据流](data-flow.md)
- [目录](directory-structure.md)
- [索引](../_index.md)
