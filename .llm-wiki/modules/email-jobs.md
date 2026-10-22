---
title: 邮件与后台任务
updated: 2026-10-21
sources:
  - lib/inngest/functions.ts
  - lib/actions/alert.actions.ts
  - lib/actions/auth.actions.ts
---
# 邮件与后台任务

Inngest 管理可选欢迎信、周报摘要和价格提醒，Nodemailer 发送邮件。Authentik 首次创建本地用户时可发送欢迎事件；事件失败不撤销身份创建。
价格提醒由 `hasFinnhubQuotes` 和 `alertsEnabled` 限制：当前 US/Binance，realtime 模式；CN/HK 未新增提醒支持。
不活跃用户营销任务已移除。仅部署 Web/Adapter/Mongo 不等于 Inngest 调度和 SMTP 已启用；具体配置状态归权威文档。

# See Also

- [行情](market-data.md)
- [认证](auth-database.md)
