---
title: 验证入口
updated: 2026-10-21
sources:
  - __tests__/market-adapter.test.ts
  - market-adapter/test_adapter.py
  - scripts/index-frontend.mjs
---
# 验证入口

执行 `npm test`、`npx tsc --noEmit`、变更文件 ESLint 与 `git diff --check`。市场用例覆盖 A/HK routing、Shanghai alias、US fallback、CN/HK 午休。
Python unittest 在 market-adapter 依赖环境运行 `python -m unittest -v test_adapter`；测试文件可通过 Compose run --rm 的只读 -v mount 提供。覆盖 inflight 去重、timeout→backup、30 秒 cooldown、stale 最大存活、子进程 timeout kill、腾讯 GBK 字段/市值/成交时间、非有限数和符号校验。
运行时测试需登录后打开两类 dashboard/detail 和 `/api/quotes`，以及内部 `/quote`、`/search`、`/history`。公网发布同时验证 HTTPS、静态资源、Secure/HttpOnly 会话 Cookie、注册、密码登录、升级前测试账号密码兼容和匿名行情 401；health 200 单独不能证明数据可用；临时测试账号必须定向删除，不删除其他用户。
前端定位执行 `node scripts/index-frontend.mjs`；只读索引与既有缺口放忽略目录，新增/改动控件必须补 data-testid。

# See Also

- [配置](setup.md)
- [页面](../modules/ui-watchlist.md)

CI 定义 .github/workflows/ci.yml，Node 22 / Python 3.11；不使用生产密钥、不自动部署。组合验证 npm run verify，覆盖单测、类型、前端定位及文档。
