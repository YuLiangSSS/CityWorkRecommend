# 微信云托管部署记录

## 2026-12-28 13:46 GitHub 流水线自动部署（最新）

- 仓库：<https://github.com/YuLiangSSS/CityWorkRecommend>（master），本地 origin 已绑定；`git ls-remote origin` = `ac3a673… refs/heads/master`。
- 微信云托管 服务设置 → 流水线：代码源 GitHub / 代码仓库 YuLiangSSS/CityWorkRecommend / 分支 master / 目标目录 backend / 端口 8080 / Dockerfile 名 Dockerfile / 已勾选「推送到 master 时触发流水线」；企业微信群通知未开启。GitHub OAuth（cloudbaserun）已授权（用户 GitHub Mobile 确认）。
- 验证：13:46:09 推空提交 `ac3a673 ci: verify GitHub-triggered CloudRun pipeline` 到 origin/master → 部署发布出现「流水线部署中...」→ 自动生成 **springboot-ylwq-015** → 服务正常，1 实例，发布方式显示 `YuLiangSSS/CityWorkRecommend`，发布时间 13:46:09。`/api/meta/app` 正常（contentModerationConfigured=true）。
- 以后 `git push origin master` 即自动构建部署，不再本地上传 zip。详见 `docs/GITHUB_AND_CICD.md`。

## 2026-12-28 12:10 数据万象内容审核（上一版）

- 线上版本：`springboot-ylwq-014`（2026-12-28 12:10:25，本地上传，1 个实例，服务正常，端口 8080）。
- 版本链：`012` → `013`（12:02:31 server config change：服务设置 JSON 环境变量加入数据万象配置）→ `014`（12:10:25 手动上传新代码：ContentModerationService 改接腾讯云数据万象文本+图片审核 SDK）。
- 新环境变量（微信云托管 服务设置→环境变量，JSON 保存）：`CONTENT_MODERATION_ENABLED=true`、`CONTENT_MODERATION_PROVIDER=tencent_ci`、`TENCENT_CONTENT_MODERATION_SECRET_ID/SECRET_KEY`（CAM 子账号 `citywalk-moderation`，QcloudCIFullAccess）、`TENCENT_CONTENT_MODERATION_REGION=ap-shanghai`、`TENCENT_CONTENT_MODERATION_BUCKET=7265-residential-lizard-d6css8e5c4840-1564536454`。原 `COS_BUCKET=7072-...` 云存储桶未动。详见 `docs/CONTENT_MODERATION.md`。
- 数据万象控制台（同一个 bucket 7265...）：已开启图片自动审核配置（全桶/默认策略/每日100张/0.60元日）与文本自动审核配置（全桶/txt,html/默认策略/每日100条/1.32元日）——12-28 11:22 与 11:27。
- 验证：`/api/meta/app` → `contentModerationProvider=tencent_ci, contentModerationConfigured=true, capabilities=[text,image]`；直调 service 文本 PASS、图片 PASS；云上 POST `/api/posts` 文本+图 → `moderationStatus=PASS, imageModerationStatus=PASS`，入库 PUBLISHED；3 条联调测试帖已在 DMS 删除（post 恢复 7 条含1 pending，public=6）。team 状态维持 1/4 RECRUITING、2 ONGOING、3 FINISHED。
- 代码：`ContentModerationService` 重写，新增 `com.qcloud:cos_api:5.6.246`；`application.yml` 加 `bucket`/`biz-type`，默认 provider `tencent_ci`；`PostService.create()` 调 text+image 两路。

## 2026-12-27 20:18 现场反馈修复（上一版）

- 线上版本：`springboot-ylwq-012`（2026-12-27 20:18:15 发布，1 个实例，服务正常，端口 8080）。
- 版本链：`springboot-ylwq-010`（18:26）→ `springboot-ylwq-011`（20:06，CORS 白名单补默认域名）→ `springboot-ylwq-012`（20:18，SecurityConfig 放行 `/covers/**` `/textures/**` `/favicon.ico`）。
- 根因（详见 `docs/testing/第五轮-白屏与弹窗修复记录.md`）：`app.cors.allowed-origins` 只有本地 5173/4173，默认域名的 ES module 请求带 Origin 被 Spring CORS 判 403 `Invalid CORS request`；HTML 能打开但 JS/CSS 全被 403，所以标题在、页面白。修完后 `/covers/*.svg` 又 401（未 permitAll），012 一并修复。浏览器实测：点完腾讯云默认域名「风险提醒 → 确定访问」后，页面完整渲染首页文案，资源全部 200（仅 favicon.ico 404 无影响）。
- 另修复小程序弹窗位置（`.mask` 缺 `justify-content:center` 导致窄弹窗贴左）、所有弹窗页面用 `page-meta page-style="overflow:hidden"` 锁底页滚动、`routes/detail.onPageScroll` 在 `showPoster` 时回弹滚动位置。见第五轮记录与截图 36–39。

## 2026-12-27 第四轮部署（上一版）

- 线上版本：`springboot-ylwq-010`（2026-12-27 18:26:18 发布，本地上传，1 个实例，服务正常，端口 8080）。
- 本轮版本链：`springboot-ylwq-008` → `springboot-ylwq-009`（18:13：Vue 前端 dist 合并进 `backend/src/main/resources/static/` + SPA fallback + 腾讯云 TMS 内容审核代码 + 商家端接口/页面 + coupon 跳转字段；包体 2,035,870 B ≤ 2 MiB）→ `springboot-ylwq-010`（18:26：TeamService 跳过 1–4 号演示队、DemoDataInitializer 每次启动复位演示队三态，修掉跨天又全部 FINISHED 的持久问题）。
- 数据库：DMS 执行 `deploy/mysql/03-20261227_merchant_moderation.sql`（7 条 SQL 全成功：app_user.merchant_id、coupon_template 三个 jump/radius 列、商家4、账号 luckin、券6）；随后用新版 01-schema + 02-seed 全量重建（62 条 SQL 成功），最终 team 1/4 RECRUITING、2 ONGOING、3 FINISHED；credit(2)=96、user_interest=4、notification=3。
- 验证：`GET /` 200 text/html（不再是 401 JSON，Vue 首页直接渲染）；`/admin/login`、`/merchant/login` 200 HTML；`/api/auth/admin-login` luckin/luckin123 → role MERCHANT；`/api/merchant/dashboard|profile|coupons|settlements` 200；`/api/coupons/nearby?lat=30.25925&lng=120.14835` 返回 id=6 瑞幸券（distanceKm=0.0, claimRadiusM=1000, jumpAppId=wx21c7506e98a2fe75）；`/api/meta/app` contentModerationConfigured=false（待密钥）。
- 截图：`docs/testing/screens/23`–`35`；详细验收见 `docs/testing/第四轮-审核商家端与附近券-验收记录.md`。
- 待配置：`CONTENT_MODERATION_ENABLED=true`、`TENCENT_CONTENT_MODERATION_SECRET_ID`、`TENCENT_CONTENT_MODERATION_SECRET_KEY`（可选 `TENCENT_CONTENT_MODERATION_REGION=ap-guangzhou`）——见 `docs/CONTENT_MODERATION.md`。

## 2026-12-23 复检与再次部署（前一轮）

- 线上版本：`springboot-ylwq-008`（2026-12-23 18:41:47 发布，本地上传），状态“服务正常”，1 个实例。
- 版本链：`springboot-ylwq-006`（TeamService 定时任务修复 + DemoDataInitializer 演示队伍时间刷新）→ `springboot-ylwq-007`（服务配置：最小实例 1，`PUBLIC_BASE_URL` 改为默认测试域名）→ `springboot-ylwq-008`（全量真实图片 + 同一份后端代码）。
- 数据库：`springboot_demo` 用 `deploy/mysql/01-schema.sql` + `02-seed.sql` 全量重建（60 条 SQL 成功）。核验：team 1/4 RECRUITING、2 ONGOING、3 FINISHED；app_user.credit_score=96；user_interest=4；notification=3；app_user=8/cw_route=8/route_spot=39。
- 服务设置：实例副本数 最小 1 / 最大 5；默认域名已点击续期，浏览器操作有效期至 2026-12-23 21:48；`PUBLIC_BASE_URL=https://springboot-ylwq-368139-12-1564536454.sh.run.tcloudbase.com`。
- 说明：中途一次误把端口填成 65536 导致“创建版本失败”（端口必须 1~61000），已改回 8080 重新部署成功；该失败版本未产生线上版本。

## 已配置资源

| 项目 | 值 |
|---|---|
| 环境 ID | `prod-d3gseqx3n422eb32b` |
| 服务名称 | `springboot-ylwq` |
| 当前线上版本 | `springboot-ylwq-015`（2026-12-28 13:46，GitHub 流水线） |
| 容器端口 | `8080` |
| 默认测试域名 | `https://springboot-ylwq-368139-12-1564536454.sh.run.tcloudbase.com`（2026-12-27 显示浏览器操作有效期至 20:07，当前有效） |
| 自定义域名（待备案） | `api.yulau.space` |
| MySQL | 云托管 MySQL 5.7，内网地址 `10.21.103.61:3306`，库 `springboot_demo` |
| Redis | 云托管内网服务 `citywalk-redis`，镜像 `redis:latest`，端口 `6379`，内网域名 `gdmpsrpz.citywalk-redis.kcwpgbd4.0egscf0x.com` |

## 服务端环境变量（服务设置 → 环境变量）

- `SPRING_PROFILES_ACTIVE=mysql`
- `MYSQL_DB=springboot_demo`
- `MYSQL_ADDRESS` / `MYSQL_USERNAME` / `MYSQL_PASSWORD`：云托管 MySQL 自动注入，保持原值
- `REDIS_HOST=gdmpsrpz.citywalk-redis.kcwpgbd4.0egscf0x.com`
- `REDIS_PORT=6379`
- `PUBLIC_BASE_URL=https://api.yulau.space`
- `APP_DEMO_MODE=true`
- `CONTENT_MODERATION_ENABLED=true`、`CONTENT_MODERATION_PROVIDER=tencent_ci`、`TENCENT_CONTENT_MODERATION_SECRET_ID` / `TENCENT_CONTENT_MODERATION_SECRET_KEY`（已填，不记录值）、`TENCENT_CONTENT_MODERATION_REGION=ap-shanghai`、`TENCENT_CONTENT_MODERATION_BUCKET=7265-residential-lizard-d6css8e5c4840-1564536454`

## 数据库初始化

已在云托管 MySQL 的 `springboot_demo` 库执行 `deploy/mysql/01-schema.sql`（31 个对象，全部成功）与
`deploy/mysql/02-seed.sql`（22 条 INSERT，全部成功；重复执行时个别索引会报 Duplicate key，可忽略）。
核对结果：`app_user=8`、`cw_route=8`、`route_spot=39`、`post=7`。

## 部署方式

1. 在 `backend/` 放 `Dockerfile`（多阶段 Maven 17 构建）、`settings.xml`（腾讯云 Maven 镜像）、`.dockerignore`。
2. 打包上传：根目录需含 `Dockerfile`、`pom.xml`、`settings.xml`、`src/`，且 `< 2 MiB`。
   用 `deploy/cloud/build_backend_package.ps1`（或 `python -m zipfile`）生成，注意 ZIP 必须使用 `/` 路径分隔符。
3. 微信云托管 → 服务 `springboot-ylwq` → 部署发布 → 手动上传代码包 → 端口 8080 → 发布。
4. 后续改环境变量会生成新的 `server config change` 版本并自动上线。

## 自定义域名与 DNS

Spaceship（yulau.space）DNS 当前记录：

- `_cloudbase-challenge.api`　TXT　`prod-d3gseqx3n422eb32b`（域名归属权验证，已通过）
- `api`　CNAME　`prod-d3gseqx3n422eb32b.tcbaccess-in.tencentcloudbase.com`（自有 `api.yulau.space`）
- 另外曾上传自签证书 `api.yulau.space.crt` / `api.yulau.space.key` 作为 HTTPS 占位

**未完成项**：在微信云托管绑定 `api.yulau.space` 时，控制台接口返回
`InvalidParameter.HTTPServiceDomainNotICP, 域名未备案`（关闭 HTTPS 后同样报错）。
这是云端 ICP 备案校验，不是 DNS 或证书配置问题；域名归属权已经通过 TXT 验证。
待域名在腾讯云完成 ICP 备案后，重新在「自定义域名 → 绑定域名」提交即可（证书已上传）。
在此之前小程序/公众号访问走 `wx.cloud.callContainer`（不依赖域名，也无需备案）。

## 小程序侧

- `miniprogram/utils/config.js`: `CLOUD_ENV=prod-d3gseqx3n422eb32b`、`CLOUD_SERVICE=springboot-ylwq`、
  `USE_CLOUD_CONTAINER=true`，`API_BASE=https://api.yulau.space/api`、`WS_BASE=wss://api.yulau.space`、`ROOT_BASE=https://api.yulau.space`。
- `miniprogram/app.js` 的 `onLaunch` 调 `wx.cloud.init({ env: CLOUD_ENV })`。
- `miniprogram/utils/request.js` 的 `request()` 优先走 `wx.cloud.callContainer`（config.env + header X-WX-SERVICE），
  失败时可回退 `wx.request`（自定义域名未备案时留作后备）。

## 验证

- 公网默认域名：`GET /api/routes/hot?limit=1` → 200 业务成功；`POST /api/auth/dev-login` + `GET /api/auth/me` 通过。
- 启动日志：`The following 1 profile is active: "mysql"`；Spring Data Redis repository 初始化、无连接报错。
- 云托管 MySQL 数据与 H2 seed 一致（8 用户 / 8 路线 / 39 个点位 / 7 条动态）。

## 预览版图片空白的修复

手机预览截图能显示「运河边·拱宸桥工业遗存」等推荐文案（该标题只在云托管 MySQL 的 seed 里，不在小程序
`utils/demo.js`），说明 `wx.cloud.callContainer` 已通、后端已生效，页面加载的是真实后端数据。
图片空白的原因是 `ROOT_BASE` 仍指向已通过归属验证但尚未完成 ICP 备案、绑定未生效的 `api.yulau.space`。

修复：`config.js` 的 `ROOT_BASE` / `API_BASE` / `WS_BASE` 临时改回云托管默认测试域名与 WebSocket 地址；
同时 `format.js` 的 `resolveImage()` 把 `/assets/route-N.jpg` 映射到小程序包内已有的
`/assets/images/covers/route-N.jpg`，`/assets/avatar-*` 映射到默认头像，封面不再依赖网络域名。
重新在微信开发者工具「编译」并「上传」后，手机重新进入预览版即可。若预览仍提示域名不合法，
在开发者工具「详情 → 本地设置」勾选「不校验合法域名、web-view（业务域名）、TLS 版本以及 HTTPS 证书」。
