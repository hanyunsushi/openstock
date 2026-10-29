---
title: 当前文档同步状态
updated: 2026-10-29
baseline_commit: 9dad1f551700d9a8b609920c2a5fcee2dfebf919
---
# 当前同步范围

| 变化 | 事实所有者 |
| --- | --- |
| 全站Kreeper前端、SF图形、品牌、动效、表格背景交替与响应式 | [前端设计](guides/frontend-design.md) |
| 手动持仓、统一币安估值/热力图与账户配色 | [个人组合](modules/personal-portfolio.md) |
| Console共享视图、顶栏/portal与静态资源放行 | [Console模块](modules/console-microfrontend.md)、[认证](modules/auth-database.md) |
| 兼容依赖补丁、提交/发布、恢复点、保留清理与生产验证边界 | [项目权威](../docs/project-context.md)、[回执](guides/design-release-20261029.json) |

当前源码已推送两分支并发布独立站与Console；159项JS测试/4跳过、7项Adapter测试、类型/定向lint、ARM64 Next/ESM构建、110 locator/零缺口及CI通过。公网44项资源/API/页面与双入口OIDC保护验证通过，两端真实登录与只读资产/搜索入口另验；真实保存持仓、偏好写入及私人币安未验收。本地fixture的完整热力图、录入和多宽度证据仍归前端指南，不能替代正式数据验收。

权威保留人工决定，导出由docs:sync生成；未提交的setup修改与Console其他任务文档保持原样，不夹带发布。
