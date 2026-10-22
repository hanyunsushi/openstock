---
title: 目录
updated: 2026-10-12
sources:
  - package.json
  - docker-compose.yml
---
# 目录

| 路径 | 职责 |
| --- | --- |
| `app/(auth)` | Authentik 唯一登录；旧注册/重置入口跳转 |
| `app/(root)` | Dashboard、自选、股票详情、Profile |
| `app/(marketing)` | 公开介绍 |
| `app/api` | Auth、quotes、Inngest、用户 Binance 与 Console bridge |
| `microfrontend` | ESM 生命周期、Next 适配与客户端 API bridge |
| `components/views` | 独立站与 Console 的共享业务视图 |
| `deploy` | 受保护的备份、Authentik/环境、源码与网关安装脚本 |
| `components` / `hooks` | 交互和报价显示 |
| `lib/actions` | 行情、自选、提醒、认证动作 |
| `database` | 连接和 Mongoose models |
| `market-adapter` | Python provider 隔离、数据规范和单测 |
| `scripts` / `__tests__` | 维护和验证 |
| `.llm-wiki` | 源码知识 |
| docs | 开发入口、功能计划和权威只读导出 |
| .github/workflows | 无生产凭据 CI，不自动部署 |
| `.frontend-index` / `.codegraph` | 本机生成索引，忽略提交 |

# See Also

- [系统](overview.md)
- [配置](../guides/setup.md)
