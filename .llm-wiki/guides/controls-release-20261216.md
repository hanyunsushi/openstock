---
title: OpenStock 控件双端发布
updated: 2026-12-16
---

# 共享控件与两端验证

独立站和内嵌版共用 Inter 与 IBM Plex Sans SC。账户、语言和资源触发器使用纯文本，保留原 Fill 图标状态。现金币种与账户币种复用选择器。菜单和表单选择保留原键盘及焦点语义，按可视视口决定浮层位置。原有顶栏根节点白底修复一同发布。

[实现入口](../../components/ui/anchored-panel.tsx) · [项目权威导出](../../docs/project-context.md)

发布源码 `77155233860c9b2a37dd1ddd96756c1b4eb4322e`。Console 发布 `console-20261216-controls-a`。镜像摘要 `sha256:063ad0a5977035950230477289c4afc6b0080be1ab4d2c9ef5e528e4fbc4d4b4`。回滚入口 `openstock-openstock:rollback-controls-20261216-7d6f650`。

应用 331 项通过，4 项按原配置跳过。适配器同版隔离容器 32 项通过，类型检查和索引通过，146 个定位标记零缺口。生产匿名受保护接口、A 股和港股行情及 25 个源站资源通过。旧版已接入的 /_vercel/insights/script.js 在 OCI 返回登录 HTML，浏览器报告脚本语法错误。未改动统计配置。

公网 Chromium 在 1280px 和 390px 模拟触屏检查八个入口，共 16 个样本。抽查的纯文本与实心操作分别为 400 和 500，按钮高 32px 和 44px，无横向溢出。未做生产登录写入、iOS 真机或完整恢复启动演练。
