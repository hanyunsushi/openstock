---
title: 验证入口
updated: 2026-10-21
sources:
  - __tests__/market-adapter.test.ts
  - market-adapter/test_adapter.py
  - scripts/index-frontend.mjs
---
# 验证入口

执行 `npm test`、`npx tsc --noEmit`、变更文件 ESLint 与 `git diff --check`。Auth/Binance 单测覆盖 OIDC issuer/subject/group/expiry、AES-GCM owner AAD 和篡改、只读权限 fail-closed、估值、匿名/用户隔离、public quote routing 与中英文字符串。
Python unittest 在 market-adapter 依赖环境运行 `python -m unittest discover -v`；测试文件可通过 Compose run --rm 的只读 -v mount 提供。覆盖 inflight 去重、timeout→backup、30 秒 cooldown、stale 最大存活、子进程 timeout kill、腾讯 GBK 字段/市值/成交时间、非有限数和符号校验。
运行时行情测试需登录后打开 dashboard/detail 和 `/api/quotes`，以及内部 `/quote`、`/search`、`/history`。生产发布还须实测 Authentik OIDC 和真实 Binance 用户只读 key；本地单测不能替代租户/账户验收。health 200 单独不能证明数据可用；测试身份清理必须限定测试对象，不触碰其他用户。
前端定位执行 `node scripts/index-frontend.mjs`；只读索引与既有缺口放忽略目录，新增/改动控件必须补 data-testid。

微前端先执行 `npm run build:microfrontend`，再以安装好的 Playwright module 运行 `scripts/verify-microfrontend.mjs`。测试只用合成身份/资产与屏蔽第三方脚本，检查 1440/390/360px 的六页布局、CSS/portal 隔离、中文切换和卸载；不替代真实供应商/SSO 验收。`node scripts/verify-oidc-entry.mjs` 会在真实两个入口创建临时 OAuth state 并尝试虚构无效授权码，检查拒绝及 host-only Cookie，不创建用户、不泄露 state/cookie、不完成真实登录。

# See Also

- [配置](setup.md)
- [页面](../modules/ui-watchlist.md)

CI 定义 .github/workflows/ci.yml，Node 22 / Python 3.11；push 触发分支为 `main`、`codex/**` 和用户指定的 `openstock-kreeper`，不使用生产密钥、不自动部署。组合验证 npm run verify，覆盖单测、类型、前端定位及文档。

`__tests__/authentik-login.test.ts` 通过临时 OIDC discovery/JWKS、RSA 签名 ID token、memory adapter 与真实 Better Auth handler 回调，验证新管理员创建、再次登录的降级/升级以及客户端 role/exp 修改被拒绝；不依赖生产数据库或真实用户凭据。

行情系统的共享身份样本、默认展示范围覆盖断言、25标的并发和只读109项实网矩阵见[行情模块](../modules/market-data.md)。新增默认股票/币种必须同步coverage-cases.json，不能只验证最初用户指出的ETF。
