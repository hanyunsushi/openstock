---
title: OpenStock Wiki Schema
updated: 2026-10-30
last_synced_commit: b1557b3d8462b983985ee68e40c5e87fb734fdf9
commit_policy: committed
authority_entry: ../docs/project-context.md
---
# 元数据

TypeScript / Next.js 15 App Router / React 19；Python 3.11 / FastAPI；MongoDB 7；npm + Docker Compose。入口为 `app/`、`lib/actions/`、`market-adapter/app.py`，测试为 Vitest 和 unittest。
Wiki 跟随正式项目提交策略；last_synced_commit 是文档编译时的基准 HEAD，包含当前工作树事实；agent.md 是本机入口，docs/project-context.md 是只读导出。

# 所有权

`agent.md` 的 Obsidian 源管理运行状态/发布/权限；Wiki 管理代码事实；AGENTS 管理 Agent 行为；README 等人工文档保留。
页面由索引两次点击内可达，源码引用使用文件加 symbol，不设 `_log.md`。

[索引](_index.md) · [权威文档](../docs/project-context.md)
