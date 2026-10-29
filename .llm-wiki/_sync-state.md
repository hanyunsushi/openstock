---
title: 当前文档同步状态
updated: 2026-10-29
baseline_commit: 80769c03ab9122aab97fa2eb9bd081adace3d9bd
---
# 当前同步范围

包含当前 HEAD 与未提交工作树，保留任务开始前的 setup 和权威导出修改。

| 变化 | 事实所有者 |
| --- | --- |
| app / components / 字体、Motion14.3.0、SF原轮廓配对、圆角表格、分组滑块、请求准备门控与TradingView生命周期 | [前端设计](guides/frontend-design.md)、[页面模块](modules/ui-watchlist.md) |
| microfrontend 的共享资产页、WorkspaceActions顶栏菜单/portal scope 和字体资源 | [Console 模块](modules/console-microfrontend.md) |
| 手动持仓模型/API、统一币安估值、USD参考汇率、账户行情配色与公司Logo | [个人组合](modules/personal-portfolio.md)、[前端设计](guides/frontend-design.md) |
| 用户批准的视觉迁移、本地验证与未发布边界 | [项目权威文档](../docs/project-context.md) |

源码、TypeScript、单测、ESLint、Next/ESM构建、前端locator与文档链接分别核对；索引99个TSX文件、110个locator、零缺口。浏览器使用合成身份/原生业务数据与真实供应商图表，不替代生产SSO/私人资产验收。全量迁移阶段66组独立站/27组嵌入布局与后续快照分开记录，不以旧图形证据代替当前SF实现。

本轮补充真实组件动效及取消边界，逐帧/慢请求/响应式证据与模拟减少动态范围由[前端指南](guides/frontend-design.md#动效与请求就绪)维护；沿用未发布边界。

当前合同核对包含50个SF语义映射/80个原轮廓的来源验证、Motion根宽度与同树文字错峰、完整footer、300ms按钮悬浮、圆角滑块、16px/12px内容留白及18px表格/内缩线。五宽度工作台、四宽度编译Console和390px自选/架构页，以及实际分组/3M参数、SF菜单和portal卸载证据由前端指南管理。Apple图形的平台发布限制保留在第三方说明与权威文档；当前仅本地未发布。

搜索样式修正覆盖内缩圆角填写框、独立关闭区、完整代码与两层结果、唯一待选态及短视口内部滚动；交互保留cmdk/Radix，国家选择器默认样式不变。当前源码合同归前端指南，本地合成数据验证不代表真实供应商搜索验收。

个人资产扩展149项JS测试通过/4跳过；Next/ESM、TypeScript、定向ESLint与locator检查通过。8组独立站/编译Console资产页测量与录入、编辑、配色持久、手机键盘、portal/卸载证据归前端指南。公共Frankfurter汇率入口返回USD基准与CNY/HKD日期数据；品牌文件和Console逐字节一致。未做正式数据库、真实SSO或私人Binance验收，未部署。

侧栏配色校正仅涉及CSS与文档：白底、独立导航前景/选中/图标色、统一品牌/顶栏玻璃及边线，侧栏品牌16px、收起中线35.5px。1167桌面/390手机抽屉、264/72宽度、键盘状态和导航关闭测量通过；原生ESM、类型、locator与文档检查保持有效。未发布。

表格配色采用用户明确修订的背景交替规则：表头保持不变，数据区与实际白/FAFAFA承载面相反，纯表格包装透明继承。规范、独立示范与OpenStock CSS已同步；源码/构建、桌面/390/360px实际配色、圆角和内部滚动证据由前端指南维护。此次仅本地视觉变更，不更新生产状态。
