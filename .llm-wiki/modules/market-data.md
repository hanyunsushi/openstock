---
title: 行情和搜索
updated: 2026-10-12
sources:
  - lib/actions/finnhub.actions.ts
  - lib/market-adapter.ts
  - market-adapter/app.py
  - market-adapter/providers.py
---
# 行情和搜索

`getQuote` 和 `getLiveQuotes` 路由 US 到 Finnhub、CN/HK 到 Adapter。`getCompanyProfile` 对 A/HK 复用报价的名称/币种/交易所，并把市值转换为 Finnhub 百万单位。
`getWatchlistData` 复用统一报价，新闻和提醒保持上游 Finnhub 范围。

`market-adapter/app.py#load` 负责 cache、failure cooldown、同请求去重、四进程上限。`run_provider` 用子进程 timeout 和 kill 限制同步库阻塞。
`providers.py#tencent_quote` 处理 GBK/波浪分隔字段，`ak_quote` 使用 `stock_bid_ask_em`。
`baostock_history` 按前/后/不复权映射 2/1/3，登录前检查 TCP；`ak_history_tx` 和 `ak_history` 为腾讯/东方财富日线备用。成交量统一为股，金额为币种基本单位。

# See Also

- [API](../apis/market-data.md)
- [缓存](../concepts/symbols-cache.md)
- [数据流](../architecture/data-flow.md)
