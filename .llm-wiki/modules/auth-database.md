---
title: 认证与数据库
updated: 2026-10-12
sources:
  - lib/better-auth/auth.ts
  - database/mongoose.ts
  - middleware.ts
---
# 认证与数据库

`createAuth` 使用 Better Auth 1.7.7、Mongo adapter 和 Next cookies；运行时 `getAuth` 强制取得数据库；构建阶段省略数据库避免镜像构建依赖运行实例。账号附加 country/investmentGoals/riskTolerance/preferredIndustry。
`getSession` 是 request cache，`requireUserId` 是动作权限入口。Middleware 只判断 cookie 存在并跳转，不能替代服务端 session 检查。
邮箱密码注册默认无需邮件验证；账号 linking 关闭。Google/GitHub、SMTP 配置缺失时相应功能不可用。HTTPS baseURL 使会话 Cookie 使用 Secure；实际注册/登录验证归权威文档。
MongoDB 持久化数据归部署卷；密码初始化环境变量仅对新数据目录有效。

# See Also

- [页面和自选](ui-watchlist.md)
- [配置](../guides/setup.md)
