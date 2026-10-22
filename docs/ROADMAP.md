# OpenStock 下一阶段改造

状态日期：2026-10-23。用户指定工作分支 `openstock-kreeper`；SHA 相同且无 PR 的旧远端分支 `codex/authentik-binance-i18n` 已删除，main 与 upstream 保留。阶段 0–3 已实现，OpenStock/Adapter 已更新 OCI，Console 原生 ESM 入口已启用，Authentik 独立应用已配置。合成 fixture 浏览器验收与真实供应商行情验证通过；真实 Console SSO/管理员/退出与旧账号定向清理已验收；真实 Binance 私有账户和生产普通用户角色变更仍未验收。

## 阶段 0：迁移与基线

- 本地迁至 /Users/hinaw/openstock，关联自有私有 GitHub；保留 upstream、既有定制和许可证。
- 建立 main 验证基线及 codex/ 功能分支、Node 22、CI、CodeGraph、前端定位和双层文档。
- 本阶段不发布 OCI，不删除旧账号，不改变现有登录。

## 阶段 1：Authentik 唯一登录与角色（已部署，Console 管理员登录/退出已验收）

- Better Auth 使用 generic OIDC provider；未配置完整 discovery URL、精确 issuer、client ID、client secret 时不启用 provider。
- OIDC 库先验证 ID Token 签名/issuer/nonce，再以 issuer 与 sub 作为 provider identity；禁止按 email 隐式关联旧账号。
- 角色只从已验证 ID Token 的配置 group claim 映射，默认普通用户；角色保存 token exp，管理员后端检查会在 token 到期后拒绝，group 变化在下次登录同步。
- 本地密码登录、注册、密码重置和其他社交 provider 在 UI 与 Better Auth 后端均关闭。
- authentik 已配置独立 `openstock` 应用/Provider、两个严格回调、openid/profile/email scope 与 `authentik Admins` 映射；凭据只在服务器环境中。
- 两个公网入口已验证授权启动、S256 PKCE、nonce、host-only Secure/HttpOnly Cookie，以及无效授权码拒绝。实际 Console 新用户登录、管理员 claim 与退出通过；角色升降级和客户端伪造在真实 OAuth 回调集成测试覆盖，未修改生产 Authentik 组作普通用户演练。

## 阶段 2：个人设置绑定币安与资产（已部署，私人账户验收待完成）

- 个人设置提供绑定、更新、验证及解绑；凭据使用 AES-256-GCM 加密，密钥只经服务器环境注入，数据库字段默认不选择。
- 私有资产 API/Server Action 从当前 session 取得 userId，不接受客户端 userId；响应 no-store，无共享个人资产缓存。
- 只读取现货余额与 public ticker 估值；要求 enableReading、拒绝已知写权限及所有未知响应权限，没有成本、盈亏或交易操作。
- 单测覆盖加密篡改、owner AAD、只读权限、估值、匿名拒绝和 owner 查询；真实受限 API key、出口 IP 限制及用户账户展示仍需实测。

## 阶段 3：中英文与赞助广告清理（已部署）

- 提供简体中文 / English 切换及持久化；导航、个人设置、表单、错误、空态、提示、时间和数字格式统一适配。
- 保持既有 OpenStock 设计；中文长文案、窄屏和桌面不溢出。TradingView 嵌入用供应商支持的 locale，不能承诺不可控 iframe 全翻译。
- 移除赞助 CTA、捐赠入口、付费推广及相关无用路由/配置，并移除不活跃用户营销触达；保留用户主动设置的价格提醒和订阅周报。
- 保留 LICENSE、版权和必要来源署名；赞助宣传与法定许可义务分开处理。
- 增加文案完整性、切换持久化、交互 locator 和源码守门测试。
- TradingView 支持的 widget locale 跟随英文/简体中文；不可控的外部内容不承诺完整翻译。
- 已移除 README/app sponsor 入口、Funding.yml、无关产品推广和不活跃用户营销触达；保留 LICENSE、版权与作者署名。

## 阶段 4：Console 发布与旧账号清理

- 已在发布前备份 Mongo、Authentik PostgreSQL、源码配置与两个应用镜像；仅更新 OpenStock/Adapter，保留 Mongo 与其他 10 个受保护容器。
- Console 通过 `mount/navigate/unmount` 加载真实共享组件，不以 iframe 替代业务应用；两入口有独立 host-only 会话，不共享父域 Cookie。激活与回滚位置由[权威文档](project-context.md)维护。
- 旧账号清理先列明集合、数量、关联数据及 dry-run；定向删除旧身份/会话，不能删库、删卷或影响其他服务。
- 用户明确要求删除旧账号、仅保留新的 Authentik 登录；备份验证和固定 ID dry-run 后定向清理 1 个旧用户、7 个 credential account、7 个旧会话、3 条旧自选，未影响新 Authentik 绑定。
- 发布只更新 OpenStock/Adapter，保护正式 Mongo 卷、其他应用和 Tunnel 路由。
- 验收 HTTPS、唯一登录、管理员隔离、个人绑定、资产页面、中英文、广告清理和代表性 A/HK/US 行情；更新权威文档与 Wiki。

## 未完成验收

- 真实 Console SSO/管理员/退出已通过；生产普通用户和管理员升降级演练尚未执行。
- 由用户提供专用 Binance read-only Spot key，验证实际权限响应、IP allowlist、资产展示、解绑和密文 owner AAD。
- 合成 fixture 在 1440/390/360px、六条业务路由检查布局、语言切换、浮层与卸载，通过 18 组布局且无 pageerror；不代表真实登录或 TradingView 第三方内容验收。
- 旧身份清理已按用户指令完成，细节和恢复入口见[权威文档](project-context.md)。

## 当前依赖与生产状态

Authentik 与 Binance 服务端加密主密钥已配置；仍缺用户自己的 Binance 只读 API key 和 Finnhub key。A/HK 真实报价/中文搜索、A 股日线与 Binance BTCUSDT 公开行情已验证；不声称真实持仓或原生美股行情可用。当前 OCI 仅允许 Authentik 登录；旧身份已清理，新 Authentik 管理员实际登录通过，回滚材料保留。
