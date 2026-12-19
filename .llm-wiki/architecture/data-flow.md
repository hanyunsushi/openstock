---
title: 行情数据流
updated: 2026-12-19
sources:
  - lib/actions/finnhub.actions.ts
  - market-adapter/app.py
  - market-adapter/providers.py
---
# 行情数据流

Dashboard Pulse、StockHeader 和 Watchlist 使用 `getLiveQuotes`；`getQuote` 路由 A/HK 到 Adapter、BINANCE 到 public Spot、其他支持的 US symbol 优先到 Finnhub，主源未配置、失败或空报价时转 Adapter 腾讯。登录用户的 `/api/quotes` 按最多 25 个去重 symbol 调用同一路由。
US/A/HK Adapter 规范符号后共享同 key 的 inflight task；命中 cache 直接返回，miss 启动独立 provider 子进程；超时 kill，继续备用源。成功响应携带 currency/provider/fetchedAt/t；上游全失败提供 503 或十分钟内带 stale 标识的旧值。

`searchStocks` 的空查询使用上游热门股票静态表；非空查询要求登录，Finnhub 和 Adapter 独立并发，单侧失败不丢另一侧。Adapter 使用腾讯 smartbox / Eastmoney suggest 目录而非市场报价全表。
日线为内部 `/history`，BaoStock 失败时依次尝试 AKShare 腾讯、东方财富，不自动替换 TradingView 图表。

私人 Binance 资产不经过共享行情缓存：`/api/binance/portfolio` 和 Server Actions 用当前 session userId 查询单用户加密凭据，响应 no-store 后请求签名账户余额与公开报价估值。

## 组合历史采样与图表选项

`lib/portfolio-history.ts` 的 `sampleHistory` 接受按时间排列的观测。每桶保留首个最小值和最后一个最大值，沿时间向前检查两条保留记录之间的全部断点。首尾与中断规则不变。`components/portfolio/AssetAnalytics.tsx` 仅在持仓图中构造选择项，保留首次出现顺序和最后一次名称，不影响估值或收益口径。

# See Also

- [行情模块](../modules/market-data.md)
- [缓存](../concepts/symbols-cache.md)
- [系统](overview.md)

`app/layout.tsx` 仅在运行环境提供 `VERCEL=1` 时挂载 Analytics。
