---
title: 当前文档同步状态
updated: 2026-10-29
baseline_commit: 9b412ae20ca47aa432db0c6aa8cd97e71806a862
---
# 当前同步范围

| 变化 | 事实所有者 |
| --- | --- |
| 八类币安账户、独立失败状态、Earn分页、杠杆负债与合约权益 | [个人组合](modules/personal-portfolio.md) |
| Unicode/EQ标识、资金账户BTC参考估值、灰色缺涨跌与正净值面积 | [个人组合](modules/personal-portfolio.md)、[前端设计](guides/frontend-design.md) |
| 服务端加密凭据、用户隔离、只读权限与无缓存 | [个人组合](modules/personal-portfolio.md)、[认证](modules/auth-database.md) |
| 双入口产物、恢复材料、保留集合与真实读取验收边界 | [项目权威](../docs/project-context.md)、[发布回执](guides/binance-release-20261029.json) |

171项JS测试通过/4跳过，7项Adapter专项通过，类型/定向lint/100文件111 locator零缺口、ARM64 Next与ESM构建及CI通过。真实账户读到现货、资金、活期/定期理财、全仓/逐仓杠杆；两类合约返回访问限制，未改动账户权限。股票类资金资产使用供应商BTC估值换算，缺涨跌用灰色；LD收据未擅自估值或重复计入Earn本金。生产公开资源、认证保护、容器与数据保留事实归发布回执；合成持仓覆盖并不等于生产合约仓位已验收。

权威导出由docs:sync生成；原有setup修改和Console其他任务文档保持原样，不夹带发布。
