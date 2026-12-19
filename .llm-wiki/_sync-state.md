---
title: 当前文档同步证据
updated: 2026-12-19
---

## 2026-12-19 优化与生产核验

独立站仅在 Vercel 环境加载其统计组件，修复 OCI 登录页把 HTML 当作脚本执行的问题。内嵌构建使用 6426396，独立站使用 ae585d9。332 项测试与 32 项行情适配器测试通过，原套件另跳过 4 项。Chromium 与 WebKit 复验无脚本错误。数据库及行情适配器未换版。 源码 `ae585d9032`。 Console 版本 `console-20261219-optimize-a`。 [实现说明](architecture/data-flow.md)

## 页面加载、占位图与菜单文字

[设计系统接入](guides/frontend-design.md)记录加载、空状态和下拉菜单实现。发布源码 `c4824cd74b15f9a695cfe18b7d123f0f026c8d15`，Console 版本 `console-20261217-loading-a`。

Next.js 15.5.28。行情适配器 32 项测试通过，独立站匿名访问登录、受保护页跳转、未认证 API 以及沪港行情均符合预期。原有 Vercel 统计脚本路径返回 HTML，浏览器仍报告脚本解析错误，登录页可展示。

基准a4ecce8。Doc Impact Map：来源两项触发器/菜单/CSS优先级与Radix viewport归前端设计；双入口发布、并行指针、备份与保留归权威及[本批回执](guides/source-selector-release-20261103.json)。仅CSS改动，接口和权限保持。

328应用/4跳过、32Adapter、类型/locator/干净Next与MFE、449源码和三个CI通过。激活与并行Console后各86公网、8字体range及双OIDC通过；清理后健康、挂载、Mongo/A/HK行情通过。并行AI current保留30个股票文件；本批只清Web暂存及旧标签，共享Console四版保留由并行批完成。私有异机完整压缩归档、恢复清单与10层镜像核验，不等同完整启动演练。

本地编译独立站/Console桌面及Console360px菜单核对通过，390px独立站iframe受工具限制；生产管理员声明过期，拒绝/回设置正确，不宣称正向生产菜单验收，不绕过期限或写真实配置。原侧栏偶发回弹未稳定复现，无新增根除结论。

guides/setup.md并行修改保持，不纳入本批提交；canonical规范未更改，Host审计/示范与其他发布文档保持。agent.md软链接有效，权威只读导出与Wiki按实际文档检查同步。

## 透明磨砂发布同步

Doc Impact Map：磨砂材质/范围归对应设计模块；发布身份、恢复与未验范围归agent.md；六应用共享脱敏回执在Console Wiki。核对源提交、暂存和dirty边界，仅同步本批发布；无关源码/文档保持。CodeGraph MCP不可用。六仓118份Markdown/1668处本地链接、JSON、authority软链及diff检查通过；OpenStock官方docs:sync/docs:check通过（25页/173内部链接）。证据归Console `output/frosted-release-20261113/docs-lint.json`。

## 三站优选路由同步

Doc Impact Map：共享拓扑/DCV/回滚归Console路由指南，运行与私有备份归各项目authority，脱敏配置及验证归Console三站回执。四仓现有暂存/dirty范围已核对，只提交本批文档；配置-only，不触发应用重建。CodeGraph无源码结构变化；六仓118份Markdown/1685本地链接零断链，authority软链接与OpenStock官方docs检查（25页/174内部链接）通过；索引覆盖和证据归Console `output/managed-edge-20261113/`。
