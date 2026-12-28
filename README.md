# 巷游 CityWalk · 路线推荐与社交组队系统

> 于城市街巷间，与同好相遇。  
> 微信小程序 + Vue 响应式网站 + Spring Boot 后端 + 改进协同过滤推荐 + LBS 打卡 + 社交组队 + UGC 社区 + 商业化运营后台。

## 界面预览

| 登录 | 首页推荐 |
|---|---|
| ![登录](docs/images/login.jpg) | ![首页](docs/images/home.jpg) |

| 组队大厅 | 管理数据大屏 |
|---|---|
| ![组队](docs/images/teams.jpg) | ![看板](docs/images/admin.jpg) |

## 项目组成

| 端 | 目录 | 说明 |
|---|---|---|
| 微信小程序 | [`miniprogram/`](miniprogram) | 微信原生框架，C 端主入口：路线推荐、组队、打卡、社区、个人中心 |
| 响应式网站 | [`frontend/`](frontend) | Vue 3 + Vite + Element Plus，桌面/手机自适应 |
| 管理后台 | [`frontend/`](frontend) 的 `/admin` | 数据看板、用户/信用、路线库、内容审核、商家券结算、算法权重 |
| 后端服务 | [`backend/`](backend) | Spring Boot 2.7 + Spring Security JWT + MyBatis-Plus + WebSocket + Redis |
| 微服务网关（可选） | [`gateway/`](gateway) | Spring Cloud Gateway + Nacos 注册中心预留 |
| 部署与数据 | [`deploy/`](deploy) | MySQL 8 初始化脚本、Redis、docker-compose |
| 文档 | [`docs/`](docs) | 需求矩阵、API 契约、架构算法、接口密钥清单 |

## Windows 一键启动

双击项目根目录的 **`start-citywalk.bat`**：自动启动后端（8080）和网站（5173），等后端就绪后打开浏览器。  
停止服务：双击 **`stop-citywalk.bat`**。

需要额外启动 Gateway（8088）时，在命令行运行 `start-citywalk.bat gateway`。

## 快速启动（本地演示，无需 MySQL/Redis）

环境：JDK 17、Maven 3.9+、Node.js 20+、pnpm、微信开发者工具。

```bash
# 1. 后端（默认 H2 文件数据库 + Redis 自动降级，开箱即用）
cd backend
mvn spring-boot:run
# 访问 http://127.0.0.1:8080

# 2. Web 网站 + 管理后台
cd frontend
pnpm install
pnpm dev
# 用户端 http://127.0.0.1:5173
# 管理端 http://127.0.0.1:5173/admin

# 3. 微信小程序
# 用微信开发者工具打开仓库根目录，已配置 miniprogramRoot = miniprogram/
# 开发阶段在「详情 → 本地设置」关闭“校验合法域名、web-view 业务域名、TLS 版本”
# 真机调试时把 miniprogram/utils/config.js 的 127.0.0.1 改成电脑局域网 IP
```

默认 API：`http://127.0.0.1:8080/api`；WebSocket：`ws://127.0.0.1:8080/ws/chat`。

## 微信云托管（云上部署）

已完成微信云托管环境 `prod-d3gseqx3n422eb32b` 的服务 `springboot-ylwq` 部署，并接入云托管 MySQL 与内网 Redis。
小程序端默认走 `wx.cloud.callContainer`（无需服务器域名）；自定义域名 `api.yulau.space` 的 DNS 已配置，
待域名 ICP 备案完成后在控制台重新绑定。详见 [`docs/CLOUD_DEPLOYMENT.md`](docs/CLOUD_DEPLOYMENT.md)。

### GitHub 与自动部署（2026-12-28）

- GitHub 仓库：<https://github.com/YuLiangSSS/CityWorkRecommend>（master）。
- 微信云托管 服务设置 → 流水线已绑定：代码源 GitHub / 代码仓库 YuLiangSSS/CityWorkRecommend / 分支 master / 目标目录 backend / 端口 8080 / Dockerfile / 推送到 master 时触发。
- 以后 `git push origin master` 会自动构建部署；已用 `ac3a673` 实测生成 `springboot-ylwq-015`（服务正常，1实例，发布方式显示 GitHub 仓库）。详见 [`docs/GITHUB_AND_CICD.md`](docs/GITHUB_AND_CICD.md)。

### 2026-12-27 第四轮：电脑端网站 · 商家端 · 内容审核 · 附近券

- 电脑端：默认测试域名 `https://springboot-ylwq-368139-12-1564536454.sh.run.tcloudbase.com/` 现在直接打开 Vue 网站（之前是 401 JSON）。`/admin` 管理后台、`/merchant` 商家端同域可用。
- 商家端：`/merchant/login`，演示账号 `luckin / luckin123`（瑞幸咖啡（断桥店））——工作台、优惠券管理（跳转 AppID/路径/弹窗半径）、结算对账。
- 内容审核：2026-12-28 已切换为腾讯云**数据万象**（Cloud Infinite）：文本内容同步审核 `text/auditing` + 图片批量审核 `image/auditing`，`contentModerationProvider=tencent_ci`、`contentModerationConfigured=true`（CAM 子账号 `citywalk-moderation` / QcloudCIFullAccess，桶 7265-...，ap-shanghai）。详见 [`docs/CONTENT_MODERATION.md`](docs/CONTENT_MODERATION.md)。
- 附近券：小程序首页定位 1km 内出现瑞幸门店 → 右上角滑入非遮罩小卡片 → 领取进「我的券包」→ 券码弹窗「去瑞幸咖啡小程序使用 →」。
- 验收：`docs/testing/第四轮-审核商家端与附近券-验收记录.md`（截图 23–35）。

### 演示账号

| 端 | 账号 |
|---|---|
| Web 管理后台 | `admin / admin123`（超级管理员） |
| Web 管理后台 | `operator / operator123`（运营专员） |
| Web 管理后台 | `auditor / auditor123`（内容审核员） |
| Web 商家端 | `luckin / luckin123`（瑞幸咖啡（断桥店）商家管理员） |
| 小程序/网站用户 | 登录页一键演示登录 USER / LEADER |
| 短信验证码 | Spug 实发；未配置短信通道时演示码 `123456` |

## 已实现功能（对应选题 33 个功能点）

1. **用户鉴权与画像**：微信登录（本地演示模式）、JWT 登录态、手机号绑定、实名认证、兴趣标签、个人主页、信用分/等级/冻结、账号注销、异地登录提醒。
2. **路线发现与推荐**：UserCF + ItemCF + 兴趣标签 + LBS 距离衰减的改进协同过滤、推荐理由、Redis 热榜、组合检索、路线详情、地图途经点、收藏、分享海报、一键导航。
3. **社交组队**：发起组队、契约金冻结、组队大厅、入队申请与队长审批、满员/进行中/结束状态机、WebSocket 群聊、定时提醒、队友互评、退队/解散、违规举报。
4. **LBS 与 UGC**：50 米地理围栏打卡、定位精度与顺序校验、个人足迹地图、图文游记、点赞/评论/转发、话题聚合、DFA 敏感词审核、发布频控。
5. **后台与商业化**：RBAC 三角色、用户封禁/信用干预、审核工单、官方路线库、组队监控、算法权重配置、ECharts 看板、商家库、CPS 优惠券、VIP 模拟支付、结算对账。
6. **额外**：统一埋点行为表、操作审计日志、商家结算单、管理员/运营/审核员分权、接口密钥占位。

> 选题第六部分「AI 行程助手、安全守护、路线共创、场景化筛选、客服工单、邀请增长」按要求暂不实现，相关数据表/接口保留扩展位。

## 技术与算法

- 后端分层：`controller → service → mapper → entity`，统一响应 `{code,message,data}`。
- 推荐公式：`score = w_cf*(0.6*UserCF+0.4*ItemCF) + w_tag*Jaccard + w_dist*exp(-d/D) + w_hot*HotNorm`。
- 冷启动兜底：注册标签 + 同城热门 + 就近路线，并输出「因为你喜欢…」「距你 x km」推荐理由。
- 高并发：入队审批走 Redis `SETNX` + 数据库唯一约束双保险，Redis 不可用时自动切本地锁。
- 内容安全：DFA Trie 敏感词、发布频率/重复内容校验、举报工单闭环。
- 详细设计见 [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md)，33 项功能对照见 [`docs/FEATURE_MATRIX.md`](docs/FEATURE_MATRIX.md)。
- 微服务拆分：`gateway/` 可独立启动在 8088，默认代理主服务；开启 `NACOS_ENABLED=true` 后接入 Nacos discovery locator。

## 第三方接口

所有第三方能力均已统一收口并预留配置，未配置时进入演示模式：

- 微信小程序登录 / 订阅消息
- 腾讯位置服务（地图、地理围栏、逆地理编码）
- 阿里云 OSS（图片/视频）
- Spug 短信验证码（个人可用；替代无法开通的阿里云个人短信）
- 微信支付（VIP）

完整变量、申请地址和接入方式：[`docs/API_KEYS.md`](docs/API_KEYS.md)

## MySQL / Redis 模式

```bash
# 启动 MySQL 8 + Redis + Adminer（本机 3306 被占用时请改 compose 端口）
docker compose -f deploy/docker-compose.yml up -d

# 导入初始化数据（compose 首次启动会自动执行 deploy/mysql/*.sql）
# 若使用已有 MySQL，手动执行 01-schema.sql、02-seed.sql

# 用 mysql profile 启动后端
cd backend
java -jar target/citywalk-backend.jar --spring.profiles.active=mysql
```

## 测试与构建

```bash
cd backend && mvn test && mvn package
cd frontend && pnpm build
python backend/scripts/generate_assets.py   # 可选：重新生成本地演示图片
```

小程序 19 个页面的逐页测试记录与截图见 [`docs/testing/测试报告.md`](docs/testing/测试报告.md)（截图在 `docs/testing/screens/`）；图片素材来源见 [`docs/IMAGE_SOURCES.md`](docs/IMAGE_SOURCES.md)。

## 目录结构

```
backend/
  src/main/java/com/xiangyou/citywalk/
    controller/     REST 接口
    service/        业务服务（推荐、组队、打卡、UGC、商业化）
    mapper/         MyBatis-Plus
    entity/         数据实体
    websocket/      队伍群聊
  src/main/resources/
    db/             H2 schema + 演示数据
    static/assets/  本地演示图片
frontend/           Vue3 H5 + 管理后台
gateway/            Spring Cloud Gateway + Nacos（可选）
miniprogram/        微信小程序
deploy/             docker-compose + MySQL 脚本
docs/               设计文档
```

## 说明

- 项目默认使用 H2 文件库以便“下载即运行”，生产/答辩数据库可用 MySQL 8；所有 SQL 均为 MySQL 兼容语法。
- 演示图片为本地生成素材，避免微信域名校验和白屏；替换正式素材时保留 `/assets/...` 或上传至 OSS。
- 本项目为毕业设计演示系统：微信登录、腾讯地图 Key、阿里云 OSS、Spug 短信已支持本地配置；支付与实名核验为模拟/规则校验模式，正式上线前需接入真实商户服务并完成合规配置。
