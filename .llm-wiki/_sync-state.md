---
title: 当前文档同步状态
updated: 2026-10-30
baseline_commit: 994d94947f5474270d4af0b1eb72387e1c04a205
---
# 当前同步范围

| 变化 | 事实所有者 |
| --- | --- |
| 账户显示货币、独立偏好字段、FX接口与显示层换算 | [个人组合](modules/personal-portfolio.md) |
| 选择器、原币提示、失败回退与响应式 | [前端设计](guides/frontend-design.md) |
| 双入口运行产物、恢复材料与验证边界 | [项目权威](../docs/project-context.md)、[发布回执](guides/currency-release-20261030.json) |

178项JS测试通过/4跳过，7项Adapter专项，类型/定向lint/102文件114 locator零缺口、ARM64 Next与ESM构建及CI通过。保存、刷新、跨币金额、市值/涨跌、失败回退与390px编译MFE使用本地合成fixture验证；两端生产真实会话只读核对设置，正式FX接口返回带日期汇率，未改真实账户偏好。TradingView与提醒输入维持报价原币种。生产资源、认证保护和保留事实归发布回执。

权威导出由docs:sync生成；原有setup与Console其他任务修改保持。
