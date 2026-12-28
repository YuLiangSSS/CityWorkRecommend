# 内容安全审核接入说明（腾讯云数据万象 Cloud Infinite）

更新：2026-12-28　｜　线上版本：`springboot-ylwq-014`

## 已切换为「数据万象」内容审核

2026-12-27 的初版接的是腾讯云内容安全 TMS `TextModeration`。因为你已在腾讯云开通**数据万象（Cloud Infinite，CI）**，
并且数据万象的审核按文件类型拆成多个 API，现改为数据万象的内容审核 API，**文本 + 图片**都已接入：

| UGC 类型 | 数据万象 API | Java SDK 方法 | 说明 |
|---|---|---|---|
| 文本 | 文本内容同步审核 `POST /text/auditing` | `COSClient.createAuditingTextJobs(TextAuditingRequest)` | `Input.Content` 传文本 Base64（≤10000 UTF-8 字），同步返回 `JobsDetail` |
| 图片 | 图片批量审核（同步） `POST /image/auditing` | `COSClient.batchImageAuditing(BatchImageAuditingRequest)` | `Input` 列表：`Url`（公网图）或 `Content`（本地图，Base64）；最多 9 张 |
| 视频/音频/直播/文档/网页 | `VideoAuditing` / `AudioAuditing` / `DocumentAuditing` / `WebpageAuditing` | — | 当前业务是图文动态，**未接**；如以后有视频需求再按同模式加 |

### 判定映射（两套 API 相同）

`Result`：`0` 审核正常 → `PASS`；`1` 判定违规 → `BLOCK`；`2` 疑似 → `REVIEW`；其他/报错 → `ERROR`。
`PostService.create()` 在写 `post` 前：本地 DFA 敏感词 → 文本数据万象审核 → 图片数据万象审核；
任一 `REVIEW/BLOCK/ERROR` 则 `post.status = PENDING`（转后台 `/admin/posts` 人工二次审核），`auditReason` 记「腾讯云数据万象内容审核 …」。
评论 `PostService.comment()` 同样走文本审核（DFA + 数据万象）；图片审核只针对带图的动态主体。

### 代码位置与配置

- `backend/src/main/java/com/xiangyou/citywalk/service/ContentModerationService.java`
  - `checkText(String)`：`TextAuditingRequest` → `createAuditingTextJobs` → 解析 `AuditingJobsDetail.State/Result/Label/SubLabel/Score/RequestId`。
  - `checkImages(List<String>)`：`BatchImageAuditingRequest` → `batchImageAuditing` → `BatchImageJobDetail.Result/Label/Score`，返回总 `status` + `items` 明细。
  - 本地 `/uploads/...` 图片读盘转 Base64 传 `Content`；`http(s)` 图片传 `Url`（本地回退 `app.public-base-url` + 路径）。
- `backend/pom.xml`：新增 `com.qcloud:cos_api:5.6.246`（数据万象与 COS 同 SDK，含 TextAuditingRequest / BatchImageAuditingRequest）。
- `application.yml`（`app.content-moderation.*`）：
  - `enabled: ${CONTENT_MODERATION_ENABLED:false}`
  - `provider: ${CONTENT_MODERATION_PROVIDER:tencent_ci}`
  - `tencent.secret-id: ${TENCENT_CONTENT_MODERATION_SECRET_ID:}`
  - `tencent.secret-key: ${TENCENT_CONTENT_MODERATION_SECRET_KEY:}`
  - `tencent.region: ${TENCENT_CONTENT_MODERATION_REGION:ap-guangzhou}`
  - `tencent.bucket: ${TENCENT_CONTENT_MODERATION_BUCKET:}`
  - `tencent.biz-type: ${TENCENT_CONTENT_MODERATION_BIZ_TYPE:}`（留空 = 默认审核策略）
- `GET /api/meta/app` → `contentModerationProvider: tencent_ci`、`contentModerationConfigured: true`、`contentModerationCapabilities: ["text","image"]`（已配）。
- 未配置（enabled false 或缺项）：`checkText`/`checkImages` 返回 `NOT_CONFIGURED`，只走本地 DFA，不报错、不影响演示。

### 已经在云托管配好的环境变量（2026-12-28 12:02 保存 → 013；12:10 部署 014 启用）

| 变量 | 值（非密钥） |
|---|---|
| `CONTENT_MODERATION_ENABLED` | `true` |
| `CONTENT_MODERATION_PROVIDER` | `tencent_ci` |
| `TENCENT_CONTENT_MODERATION_REGION` | `ap-shanghai` |
| `TENCENT_CONTENT_MODERATION_BUCKET` | `7265-residential-lizard-d6css8e5c4840-1564536454` |
| `TENCENT_CONTENT_MODERATION_BIZ_TYPE` | 未设（空 = 默认策略） |
| `TENCENT_CONTENT_MODERATION_SECRET_ID` / `TENCENT_CONTENT_MODERATION_SECRET_KEY` | 已填（新建的 CAM 子账号 `citywalk-moderation` 的密钥，仅授 `QcloudCIFullAccess`；值不在文档里） |

> 原环境变量里的 `COS_BUCKET=7072-prod-d3gseqx3n422eb32b-1564536454` 是云开发云存储桶，未改动；
> 内容审核用的是有数据万象自动审核配置的 `7265-residential-lizard-...` 桶（TENCENT_CONTENT_MODERATION_BUCKET 专指）。

### 数据万象控制台已做的配置（浏览器操作）

在 COS 存储桶 `7265-residential-lizard-d6css8e5c4840-1564536454` → 内容审核 → 自动审核配置：

- **图片审核**：审核范围整个存储桶，智能后缀，默认策略，审核场景：色情/暴恐/政治/广告；
  每日审核上限 100 张（费用预估 0.60 元/天），2026-12-28 11:22 创建，已开启。
- **文本审核**：整个存储桶，txt/html，默认策略，场景：色情/暴恐/政治/广告/违法/谩骂；
  每日审核上限 100 条（费用预估 1.32 元/天），2026-12-28 11:27 创建，已开启。
- 自动审核作用于「未来上传到该桶的新文件」；我们业务的文本/图片**即时审核走上面的同步 API**，不依赖文件上传，
  自动审核配置只是控制台侧兜底。两个配置都设了 100/天的小上限，避免演示期间产生大额费用。

### 验证（2026-12-28）

- `GET /api/meta/app`：`contentModerationProvider: tencent_ci, contentModerationConfigured: true, contentModerationCapabilities: ["text","image"]`。
- 直调 `ContentModerationService.checkText("今天天气很好，适合去西湖边散步")` → `status=PASS,label=Normal,api=ci.text.auditing`；
  `checkImages(["https://.../assets/post-1.jpg"])` → `status=PASS,items[0].status=PASS,api=ci.image.auditing`。
- 云上 `POST /api/posts`（文本 + 图）→ `moderationStatus=PASS, imageModerationStatus=PASS, status=PUBLISHED`（7.2s；文本单独 0.88s）。
- 以上测试动态已从数据库删除，恢复到种子状态（public posts 6）。

## 举报复审（2026-12-28）

- 举报受理后 `ReportService.create()` 立即对目标内容重跑本模块的 `checkText` + `checkImages`，并以 DFA 兜底。
- 自动审核 `BLOCK` → 自动处置并办结（`report.status=AUTO_RESOLVED`），不进后台人工队列；其余结果（PASS/REVIEW/ERROR/NOT_CONFIGURED）→ `PENDING` 进入管理端「举报工单」人工复核。
- 详情见 `docs/testing/第十一轮-用户举报拉黑与自动复核记录.md`。

## 内容审核自动通过（2026-12-28 第十五轮）

- `PostService.create()`：自动内容审核 `PASS` → 直接 `POST.status=PUBLISHED`（已通过，`auditReason=自动内容审核通过`），管理员无需逐条点通过；`BLOCK` → 直接 `REJECTED`（`auditReason=自动内容审核未通过：…`）；`REVIEW`/`ERROR` → `PENDING` 转「待人工复核」。
- 管理端「内容审核」默认看「已通过」页签，原「待审核」改名「待人工复核」，只在自动审核未判定时进入。
- 详见 `docs/testing/第十五轮-内容审核自动通过记录.md`。
