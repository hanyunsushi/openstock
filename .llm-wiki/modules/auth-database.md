---
title: 认证与数据库
updated: 2026-10-21
sources:
  - lib/better-auth/auth.ts
  - database/mongoose.ts
  - middleware.ts
---
# 认证与数据库

`createAuth` 使用 Better Auth generic OAuth/OIDC、Mongo adapter 和 Next cookies；运行时 `getAuth` 连接 Mongo，构建阶段省略数据库。密码认证关闭，注册禁用，其他社交 provider 为空；Authentik 参数不完整时 provider 不注册。
Authentik 的 discovery ID Token 在库内验签 issuer/nonce 后，profile mapper 读取已验证 token 的 email/groups。account subject 额外校验精确 issuer 与 sub，并以两者作为绑定身份。account linking 关闭以阻止 email 隐式关联；旧同 email 账号需独立迁移处理。
管理员 role 从配置 group claim 解析并和 ID token exp 一起写入用户；`requireAdmin` 校验 role 与 exp。group 变更在用户下次 OIDC 登录时更新。所有管理员后端入口必须使用 `requireAdmin`，不可把客户端显示字段作为授权依据。session 是 request cache；页面仍须服务端校验 session，不能依赖 middleware 的 cookie 存在判断。
MongoDB 持久化数据归部署卷；role 与 roleClaimExpiresAt 不允许客户端设置。

独立站与 Console 使用精确 Host 选择的两套固定 baseURL/basePath 与 host-only Cookie，不配置 `.kreeper.cc` 父域共享会话。OIDC 配置保留 `email_verified` 的真实值（不伪造邮箱验证状态），身份仍以已验证 issuer+subject 为准。Console HTTP/回调细节见[微前端接入](console-microfrontend.md)。

# See Also

- [页面和自选](ui-watchlist.md)
- [配置](../guides/setup.md)
