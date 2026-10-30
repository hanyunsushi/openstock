---
title: 符号、币种和缓存
updated: 2026-10-30
sources:
  - lib/markets.ts
  - lib/china-symbols.ts
  - lib/utils.ts
  - lib/market-data.ts
  - market-adapter/app.py
---
# 符号、币种和缓存

A股和沪深场内ETF接受六位代码 + SS/SZ/SH/CN 后缀或 SSE/SZSE 前缀；范围按共享instrument-contract.json识别，目录进一步核实股票/ETF类型，不能仅凭数字前缀证明上市。上海与深圳显式标识需要匹配代码，CN由代码推断。Web由 `normalizeChinaSymbol` 统一规范化到 SSE/SZSE，Adapter从同一JSON读取合同并校验；搜索另按供应商资产类型过滤，不把代码前缀当作上市目录。港股接受 1–5 位数字 + HK 或 HKEX 前缀，补齐五位：0700.HK 和 HKEX:700 在 Adapter 中同 key。
CNY/HKD 与 USD 分开格式化。t 只用供应商成交时间，fetchedAt 表示抓取时间；stale 只在上游失败且旧值未超过 600 秒时返回。

Adapter cache 60 秒、失败 cooldown 30 秒、完整非空搜索一天/部分失败与空搜索60秒、日线一小时、最多 1000 cache/failure key；默认每源 quote timeout 四秒、search 五秒、history 十五秒，最多四个 provider child 并发。同 key 请求去重。
US 主源保留 Finnhub 独立缓存/队列，cached/realtime 模式分别决定其TTL 3600/15秒及前端polling；美股腾讯备用沿用Adapter的60秒cache与10分钟stale边界。报价失败缓存始终保留原始抓取时间，不能无限续期；原始报价最大14天成交时间边界与故障后10分钟抓取时间边界分开。公有env需在镜像构建时一致。

# See Also

- [模块](../modules/market-data.md)
- [API](../apis/market-data.md)
