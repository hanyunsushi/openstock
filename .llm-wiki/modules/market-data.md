---
title: 行情和搜索
updated: 2026-10-30
sources:
  - lib/instruments.ts
  - lib/quote-quality.ts
  - lib/actions/finnhub.actions.ts
  - lib/market-adapter.ts
  - market-adapter/instrument-contract.json
  - market-adapter/coverage-cases.json
  - market-adapter/instruments.py
  - market-adapter/quality.py
  - market-adapter/app.py
  - market-adapter/providers.py
---
# 标的合同

`instrument-contract.json` 为 Web/Python 共用的市场、代码范围、供应商类型及能力合同；`instrument-cases.json` 是双语言共用回归样本。语法识别不等于真实上市：搜索必须经过目录类型过滤，报价必须核实返回身份，保存手动持仓必须再次按请求的完整代码查目录，名称取自目录。既有持仓不会迁移、删除或重写。

CN 保存 `SSE:代码`/`SZSE:代码`，供应商使用 `.SS`/`.SZ`；HK 保存补齐五位的 `HKEX:代码`；US 保存 ticker，保留股类点号，末尾单字母连字符转点号（BRK-B → BRK.B）。显式市场不能与真实上市交易所冲突；AMEX/NYSEARCA/ARCA 使用同一适配家族。前缀正确并不允许伪造另一个代码。

| 市场 | 原生检索/报价 | 类型及币种 | 原生日线 |
| --- | --- | --- | --- |
| 沪深 | 腾讯、东方财富 | 主板/科创/创业板普通股、场内ETF和QDII-ETF；CNY | 腾讯、东方财富、股票另有BaoStock |
| 香港 | 腾讯、东方财富 | 已核实上市证券；HKD/CNY/USD柜台独立身份 | 无 |
| 美国 | Nasdaq Trader官方目录、腾讯、东方财富；配置key时合并Finnhub | 普通股/ETF/已核实上市证券；USD | 无 |
| Binance Spot | public ticker报价；未实现独立搜索目录 | 按交易对实际计价资产 | 无 |
| 其他已配置市场 | TradingView组件范围 | 不伪装成原生报价/持仓支持 | 无 |

LOF、场外基金、B股、指数、债券、权证、期权、期货及未知供应商类型不自动当股票。默认沃尔玛使用已核实的NASDAQ:WMT；完整展示样本的实网矩阵会拒绝陈旧交易所配置。港股目录类型不能稳定区分股票与基金时使用 `Listed Security`，不捏造 Common Stock。行情门户不具备交易所授权实时流保证，统一保留延迟标签。

# 检索

`refresh_search` 并发查腾讯及东方财富；非明确A/HK查询同时读取缓存的Nasdaq Trader官方上市目录，合并后按 canonical identity 去重。主源非空仍合并其他来源；精确代码优先，再按名称/前缀匹配排序。完整前缀或后缀查询仅保留对应身份；错误交易所不返回相似股票。每个门户请求最多50项；供应商本身的目录召回上限仍然存在。

Nasdaq `nasdaqlisted.txt` 与 `otherlisted.txt` 同时通过表头、测试标的、ETF字段和最低条数校验；对非ETF条目排除优先股/权证/权利/单位/债券名称；官方ETF标识优先，不因ETF名称提到债券或优先股而误过滤。目录可用时，美股门户项必须在合格官方目录中，官方类型/交易所优先、门户代码可用于召回中文名称。目录失败时允许已通过门户类型/交易所校验的结果降级返回，并标记partial。来源列表、provenance、过滤类型计数帮助识别上游新增类型，不能把未知类型静默放行。

完整非空结果缓存24小时；部分失败或空结果仅默认60秒；全源失败503，与“确实没有匹配”不同。官方目录缓存一天，源失败时最多使用自原始抓取起两天的目录并标记stale/partial。没有无限续期负缓存。

# 报价与选源

`getQuote` 使用统一身份路由：CN/HK到Adapter，US有key时先Finnhub，否则Adapter，Binance单独适配。Finnhub失败、空价、质量不合格、缺少涨跌、交易时段内成交超过20分钟、或成交超过三天时读取Adapter备用；合法的新鲜完整主源走快速路径。Adapter腾讯优先，东方财富备用；日线腾讯优先、东方财富其次、普通股最后BaoStock，ETF跳过BaoStock。

每份报价在进入缓存前校验代码、交易所、币种、有限正价、成交时间（允许5分钟时钟偏差，超过14天拒绝）、昨收/涨跌算术一致性和高低范围。有昨收时只在同一份快照内推导缺失涨跌。多份可用快照按成交分钟新旧、字段完整度、固定来源优先级选一整份，禁止跨交易日拼接字段。非交易时间仍可返回最后成交，不把抓取时间当成交时间，也不把最后成交较旧直接叫网络缓存过期。

腾讯美股保留返回交易所后缀并正确解析纽约夏令时；港股读取实际柜台币种，82800为CNY；东方财富港币以外柜台需同时符合HKEX代码段及来源名称的-R/-U标识。东方财富使用单标的secid快照，不扫描全市场。市值统一为基本货币单位；profile边界转换为Finnhub百万单位。

# 故障边界

`load` 负责同键去重、1000项有界缓存、30秒失败冷却。报价先按20毫秒窗口合并并发请求，每批最多25个代码，通过腾讯批量接口一次获取；逐标的核实代码/币种/时间，单个坏记录只为该标的启用备用。缓存和inflight仍按标的隔离，不把跨来源字段拼接。每次实际源调用单独持有四进程信号量，排队预算至少4秒，子进程超时后kill关闭阻塞socket；单标的按操作/市场记录状态，批量传输共享腾讯源状态，同时记录拒绝结果和类型过滤。连续三次传输故障触发30秒来源冷却；无此标的、未知类型或校验拒绝不会熔断整市场。

报价故障降级只在原始抓取后10分钟内返回，标记stale且保持成交/抓取时间；Web的Finnhub缓存也保持原始抓取时间，失败不能无限续期。自选缺失涨跌显示未知，不能转成0%；轮询的新快照不会继承上一快照的涨跌字段。Binance校验实际返回pair，识别已声明的计价资产；未知后缀拒绝，不默认BNB。股票日变动与币安24小时滚动变动保留各自语义，币安私人账户估值不改。

# 日线与验证

交易时段按共享合同的交易所时区、工作日和午休判断，纽约时区覆盖夏令时；未接入法定节假日历。闭市且完整的最近三天快照不因20分钟阈值额外触发慢速备用。

日线必须非空、代码/复权/周期匹配、日期有序且落在请求区间、OHLC及非负量额有效，失败继续备用。复权none/forward/backward明确映射；成交量为股、金额为货币基本单位。AKShare 1.19.1腾讯接口已转换单位，不能重复乘100/10000；东方财富原始成交量为手，在适配边界乘100。

离线入口：`npm test`、`npm run typecheck`、`npm run test:adapter`，CI使用Python unittest discover；运行环境需安装适配器requirements。只读实网入口：`npm run test:market:live -- --base http://market-adapter:8000 --history --report /tmp/market-report.json`，需处于Adapter可达网络。coverage-cases.json覆盖全部默认原生市场展示标的及关键回归：44只证券、10个Binance Spot交易对，含主板/科创/创业板、境内ETF/QDII、港币/人民币柜台、美股股票/ETF/股类、别名与三种日线复权，共109项。应用测试核对默认MARKETS项必须存在实网矩阵样本，扩展菜单时不能漏掉验收；25标的冷请求并发另有专项回归，要求一个批量源调用完成全部有效记录，并核对单个错误记录只触发自身备用。任一缺项退出非零。报告不含用户账户、持仓或秘密。

`/health`只报告进程和已发生调用状态，不能替代实网样本验收。`/capabilities`发布明确支持边界，不声称全球市场完整覆盖。免费源无可用报价时保持未知并可重试，不编造数据。

# See Also

- [API](../apis/market-data.md)
- [缓存](../concepts/symbols-cache.md)
- [数据流](../architecture/data-flow.md)
- [个人组合](personal-portfolio.md)
