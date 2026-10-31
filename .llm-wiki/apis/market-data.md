---
title: 行情 API
updated: 2026-10-30
sources:
  - app/api/quotes/route.ts
  - app/api/asset-logo/route.ts
  - lib/asset-logo.server.ts
  - market-adapter/app.py
---
# 行情 API

| 路径 | 权限 | 用途 |
| --- | --- | --- |
| Web GET `/api/quotes?symbols=AAPL,600519.SS,0700.HK` | 登录 session | 最多 25 个唯一 symbol，返回 symbol → quote 或 null |
| Web GET `/api/asset-logo?symbol=600000.SS` / Console `/api/openstock/asset-logo` | 登录 session | 沪深/港股/美股或`crypto:LTC`，同源64px PNG、canonical symbol、来源和company/fund-manager角色；可选source仅接受精确美股符号的固定Finnhub图片路径，其余忽略，绝不代理任意URL；400无效代码、404未知/不可用、401未登录，private no-store。内容适配与缓存合同见[前端](../guides/frontend-design.md) |
| Adapter GET `/capabilities` | Compose 内网 | 共用版本化市场/类型/币种/来源能力合同 |
| Adapter GET `/health` | Compose 内网 | 进程健康/源配置，不探测上游 |
| Adapter GET `/quote?symbol=600519.SS` | Compose 内网 | US/A/HK股票及沪深ETF快照；美股例AAPL/BRK.B，ETF例510300.SS/159915.SZ |
| Adapter GET `/search?q=腾讯&limit=15` | Compose 内网 | 中文名、拼音、代码目录搜索，股票及沪深场内ETF；ETF保留type=ETF |
| Adapter GET `/history?symbol=600519.SS&start=2026-09-21&end=2026-09-25&adjust=none` | Compose 内网 | 沪深历史日线 |

Search 返回result、sources和partial；每项保留source/provenance。全源故障503通过Web/Console错误状态显示，不伪装成没有匹配。

Quote 字段：c/d/dp/h/l/o/pc、code/name/currency/exchange、marketCap、provider、delayed、stale、fetchedAt，必需 t（真实成交时间）及quality=validated。数值缺失是 null，不把 NaN/Infinity 放进 JSON。
History response：symbol/provider/adjust/interval=1d/data，行含 date/open/high/low/close/volume/amount；volume 为股。adjust=none/forward/backward，日期有序且最多十年，不提供港股日线。
Adapter 错误：400 符号/范围错误，422 参数校验，503 provider timeout/失败冷却/繁忙。Adapter 不向公网映射端口，不能公开暴露无鉴权 API。

# See Also

- [行情模块](../modules/market-data.md)
- [配置](../guides/setup.md)
