---
title: 当前文档同步状态
updated: 2026-10-30
baseline_commit: a5606b3e0f31390eca1189f6806bffdf9de5bbd1
---
# 当前同步范围

| 变化 | 事实所有者 |
| --- | --- |
| 资产显示身份、EQ股票与加密货币Logo，不改后台估值 | [个人组合](modules/personal-portfolio.md) |
| 自选子菜单、SF总览、单选/语言和通知表面 | [前端设计](guides/frontend-design.md) |
| 递归导航、PNG图像桥与Host边界 | [Console接入](modules/console-microfrontend.md) |
| 双入口产物、来源修正、并行营销与恢复材料 | [项目权威](../docs/project-context.md)、[发布回执](guides/details-release-20261030.json) |

181项JS通过/4跳过、7项Adapter、49项Host、类型/lint、104TSX/117locator零缺口，干净Next/ESM/Host构建与OpenStock CI通过。编译MFE及真实Shell使用合成持仓验证，390px手机抽屉/父菜单导航和360/768px表内滚动通过；生产只读确认股票/币种Logo、EQ显示、父菜单路由与通知，不改账户数据。双入口认证、84项公网检查与真实A/HK报价通过。物理触摸、OS低动态和其他引擎未新增验收。

原有setup和Console其他任务文档/示范保留。权威导出由docs:sync生成，链接/源码引用由docs:check验证。
