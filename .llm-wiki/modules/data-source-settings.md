---
title: 管理员数据源配置
updated: 2026-11-03
sources:
  - lib/data-source-settings.ts
  - lib/data-source-settings.server.ts
  - database/models/data-source-setting.model.ts
  - app/api/admin/data-sources/route.ts
  - components/views/DataSourcesView.tsx
  - lib/navigation.ts
  - app/api/microfrontend/bootstrap/route.ts
  - __tests__/admin-navigation.test.ts
  - lib/ai-provider.ts
---
# 管理员数据源配置

管理员从侧栏独立的“后台 → 系统设置”进入，个人设置不再提供该入口；后台是静态一级标题，没有路径、图标或展开动作。页面继续使用独立站 `/admin/data-sources` 与 Console 对应路由，共用数据源视图与业务接口。bootstrap及独立站壳层仅在受信Authentik管理员声明有效时发布入口和管理员显示身份。服务端每次读取与写入均检查有效期内的受信 Authentik 管理员 claim；客户端 role、菜单可见性不能授权。`GET/PUT /api/admin/data-sources` 和对应 microfrontend 入口均 private/no-store，PUT 还校验精确同源、输入大小与 revision 乐观锁。

固定目录列出 Finnhub、行情适配器、Binance、Frankfurter/ECB、TradingView、Adanos、Gemini、MiniMax、Siray。美股报价可选自动、仅适配器或仅 Finnhub；自动保留已有备用校验，指定单一来源不会悄悄回退。A/HK 的检索、身份校验与自动来源合同保持。社交情绪可关闭，AI 主来源可选择，失败时从已配置的其他 AI 来源选择备用。模型及固定服务地址继续由既有服务端合同控制，不接受任意代理地址。

Finnhub 支持最多20个密钥；其他来源一个密钥。数据库覆盖值 AES-256-GCM 加密，随机12-byte IV，以来源ID为AAD。主密钥使用 `DATA_SOURCE_ENCRYPTION_KEY`，未指定时沿用服务端 `BINANCE_CREDENTIALS_ENCRYPTION_KEY`，均为64位十六进制；不在页面填写主密钥。数据库 secrets 默认 select:false，配置API只返回 configured/source/count，不回显明文、密文、IV或tag。空输入保留，显式 null 移除数据库覆盖并继承环境变量。没有加密主密钥时禁用密钥输入。

运行配置最多缓存10秒，保存清除缓存；已确认配置在暂时数据库故障时继续使用，首次无法读取时不绕过既有策略，管理员读取明确失败。配置状态不等于供应商已连通，只有适配器有独立健康状态。个人币安凭据仍按用户隔离，本页不管理个人交易权限。

测试覆盖过期/非管理员拒绝、同源、输入校验、密文来源绑定、随机IV、公开响应脱敏、版本冲突及数据库故障。上线与真实供应商验收归[项目权威](../../docs/project-context.md)。

[个人资产](personal-portfolio.md) · [行情](market-data.md) · [索引](../_index.md)
