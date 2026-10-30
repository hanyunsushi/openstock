---
title: 行情和搜索
updated: 2026-10-30
sources:
  - lib/actions/finnhub.actions.ts
  - lib/market-adapter.ts
  - market-adapter/app.py
  - market-adapter/providers.py
---
# 行情和搜索

`getQuote` 和 `getLiveQuotes` 路由 US 到服务端 Finnhub、CN/HK 到 Adapter、`BINANCE:<PAIR>` 到 Binance public Spot。Finnhub key 只从服务器的 `FINNHUB_API_KEYS` 读取。`getCompanyProfile` 对 A/HK 复用报价的名称/币种/交易所，并把市值转换为 Finnhub 百万单位；Binance symbol 返回 pair profile。
`getWatchlistData` 复用统一报价，新闻和提醒保持上游 Finnhub 范围。

`market-adapter/app.py#load` 负责 cache、failure cooldown、同请求去重、四进程上限。`run_provider` 用子进程 timeout 和 kill 限制同步库阻塞。
`providers.py#tencent_quote` 处理 GBK/波浪分隔字段，`ak_quote` 使用 `stock_bid_ask_em`。
沪深场内 ETF 同样进入 Adapter：腾讯 smartbox 接受 `ETF` 类型，东方财富仅接受沪深 `Fund` 且名称包含 ETF 的目录项，返回 `type=ETF`；LOF、场外联接、指数与权证不由本次扩展纳入。上海5开头与深圳159开头分别使用 sh/sz，不依赖只识别6开头的旧股票推断。ETF 的东方财富快照备用按实际 secid 单标的读取，避免 AKShare 股票买卖盘接口误判上海市场；报价保持原始小数精度与 CNY。
`baostock_history` 按前/后/不复权映射 2/1/3，登录前检查 TCP；`ak_history_tx` 和 `ak_history` 为腾讯/东方财富日线备用。成交量统一为股，金额为币种基本单位。
ETF 日线跳过 BaoStock，使用腾讯与 `fund_etf_hist_em` 备用；空结果继续备用。`lib/china-symbols.ts#normalizeChinaSymbol` 统一 Web 报价路由、手动持仓及资产标识的沪深校验，显式交易所必须与代码匹配。

# See Also

- [API](../apis/market-data.md)
- [缓存](../concepts/symbols-cache.md)
- [数据流](../architecture/data-flow.md)
