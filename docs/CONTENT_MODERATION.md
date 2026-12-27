# 内容安全审核接入说明（腾讯云 TMS）

2026-12-27 接入。实现对 UGC 动态正文与评论的机器审核，作为本地 DFA 敏感词之外的**外部内容审核**。

## 已经接入的内容

- `backend/src/main/java/com/xiangyou/citywalk/service/ContentModerationService.java`
  - 腾讯云内容安全 **TMS · TextModeration**（API Version `2020-12-29`），`tms.tencentcloudapi.com`。
  - 请求签名：TC3-HMAC-SHA256（不依赖 SDK，无额外依赖）。
  - 返回归一：`Pass` → `PASS`；`Review` → `REVIEW`；`Block` → `BLOCK`；调用异常 → `ERROR`（按待审处理，不会阻断发布）。
- `PostService.create()`：先跑本地 `DfaFilter`，再调 `contentModerationService.checkText(content)`。任一命中或 `REVIEW/BLOCK/ERROR` → 动态 `status=PENDING`、`auditReason` 记录来源（如「腾讯云内容审核 REVIEW：Polity（80分）」），进入后台「内容审核」工单二次审核。
- `PostService.comment()`：评论同样走 DFA + 腾讯云审核，命中转 `PENDING`。
- `GET /api/meta/app` 公开返回 `contentModerationProvider=tencent`、`contentModerationConfigured=false|true`，方便前端/运维检查。
- 未配置密钥时：`contentModerationService.checkText()` 返回 `NOT_CONFIGURED`，系统只走原有 DFA 敏感词，不报错、不影响演示。

## 你需要提供给我的配置（放到微信云托管 → springboot-ylwq → 服务设置 → 环境变量）

| 环境变量 | 说明 | 示例 |
|---|---|---|
| `CONTENT_MODERATION_ENABLED` | 是否启用，配好密钥后设 `true` | `true` |
| `TENCENT_CONTENT_MODERATION_SECRET_ID` | 腾讯云 API 密钥 SecretId（建议子账号，仅授 `QcloudTMSFullAccess`） | `AKID...` |
| `TENCENT_CONTENT_MODERATION_SECRET_KEY` | 腾讯云 API 密钥 SecretKey | `...` |
| `TENCENT_CONTENT_MODERATION_REGION` | 可选，默认 `ap-guangzhou` | `ap-guangzhou` |

密钥只需给我 SecretId / SecretKey，我在云托管服务设置里填写；设置后保存会生成新的 `server config change` 版本自动生效。不要在群/文档里粘贴明文密钥。

## 本地验证（未配密钥）

- `GET /api/meta/app`：`contentModerationProvider: tencent, contentModerationConfigured: false`。
- 发布正常文本：`moderationStatus: NOT_CONFIGURED`，`status: PUBLISHED`。
- 发布含「赌博」文本：`status: PENDING`，`auditReason: 命中敏感词：赌博`。
- 配置密钥后同接口会返回 `PASS/REVIEW/BLOCK` 与 `label/score/requestId`。

## 说明

- 选用腾讯云 TMS，与微信小程序同属腾讯云账号体系，文档和权限比较直接。
- 未配置的演示环境仍保持「DFA 敏感词 → 人工审核」的既有闭环；你可以随时先给密钥做联调。
