---
title: 个人组合账户与国际化
updated: 2026-10-21
sources:
  - app/api/binance/portfolio/route.ts
  - lib/actions/binance.actions.ts
  - lib/binance.ts
  - lib/binance-credentials.ts
  - database/models/binance-connection.model.ts
  - lib/i18n.ts
  - components/LocaleProvider.tsx
---
# 个人组合账户与国际化

## Binance Spot

个人设置调用 `saveBinanceConnection`、`disconnectBinance` 管理单用户连接。输入只经服务器 action 校验，验证前加 AES-256-GCM；32-byte key 来自服务端 `BINANCE_CREDENTIALS_ENCRYPTION_KEY`，userId 同时作为 GCM AAD，防止跨用户搬移密文。Mongo 凭据字段 `select: false`，只有资产请求显式选择 ciphertext/IV/tag。

`/api/binance/portfolio` 每次要求 Better Auth session，再以 session userId 查询；响应 `private, no-store`。服务端验证 Binance API permissions 要求 enableReading，明确允许只读布尔 false 与已知元数据，其余权限/未知字段拒绝。现货 free/locked 数量通过 public Spot ticker 配对估算 USDT；无交易对的资产保留为 not priced。无成交、成本、手续费与转账历史，故不估算盈亏。

公共 Binance ticker 与私人账户调用分离。公共 quote 可加入行情批次及共享行情缓存；私人余额不缓存且不跨用户共享。

## Locale

`LocaleProvider` 将语言保存于 openstock-locale cookie 并刷新 Server Components；根 HTML lang 从 cookie 初始化。字典 `lib/i18n.ts` 提供英文/简体中文，数字、货币、日期、个人偏好选项、情绪标签和受支持的 TradingView widget locale 根据选择格式化。通用弹窗关闭标签及加载态使用相同语言。外部内容不保证完整翻译。

# See Also

- [认证和数据库](auth-database.md)
- [行情数据](market-data.md)
- [开发配置](../guides/setup.md)
