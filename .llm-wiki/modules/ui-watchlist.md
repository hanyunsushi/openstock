---
title: 页面与自选股
updated: 2026-10-12
sources:
  - lib/markets.ts
  - components/stocks/StockHeader.tsx
  - components/stocks/StockLivePrice.tsx
  - components/DataFreshness.tsx
  - lib/actions/watchlist.actions.ts
---
# 页面与自选股

`MARKETS` 包含 US、CN、HK 等市场，`getMarket` 对未知值保留 US fallback，country CN/HK 自动选对应页。`isMarketOpen` 按时区/周末/午休判断，不建交易所节假日日历。
原 `pulse[].finnhub` 字段作为 native quote symbol 使用，A/HK 也经统一行情读取；`PulseTile` 按 currency 格式化价。
`StockHeader` 读取统一报价/profile，A/HK 不展示 Finnhub 专属提醒。`StockLivePrice` 把 t/fetchedAt/delayed/stale 传给 `DataFreshness`，不会把缓存快照时间冒充成交时间。
自选动作以登录用户 id 查询；TradingView 图表和财务仍为外部 embed，HK 图表保留上游禁嵌入处理。

# See Also

- [符号](../concepts/symbols-cache.md)
- [认证](auth-database.md)
- [验证](../guides/testing.md)
