# 巷游 CityWalk · Web 前端

「巷游 CityWalk」响应式 Web 端与管理后台，使用 Vue 3 + Vite 构建。用户端包含路线发现、个性化推荐、组队与实时群聊、社区、足迹地图、打卡、个人主页、优惠券和会员；管理后台包含数据大屏、用户管理、内容审核、举报工单、官方路线库、组队监控、商家、券模板、结算、算法权重、RBAC 与审计日志。

## 技术栈

- Vue 3（Composition API + JavaScript）
- Vite 6
- Vue Router 4
- Pinia 3
- Element Plus 2
- ECharts 5
- Axios
- CSS 设计变量 + 响应式布局（375px 起）

## 快速启动

环境要求：Node.js 18+，系统 pnpm。

```bash
# 在 frontend 目录
pnpm install
pnpm dev
```

开发地址默认为 `http://127.0.0.1:5173`。Vite 已配置：

- `/api` → `http://127.0.0.1:8080`
- `/ws` → `ws://127.0.0.1:8080`

生产构建：

```bash
pnpm build
pnpm preview
```

构建产物在 `dist/`。

## 环境变量

| 变量 | 默认值 | 说明 |
| --- | --- | --- |
| `VITE_API_BASE_URL` | `/api` | REST API 基线，开发时由 Vite 代理 |
| `VITE_ASSET_BASE_URL` | `http://127.0.0.1:8080` | 图片资源基线，不含 `/api`；用于 `/assets/...`、`/uploads/...` |
| `VITE_WS_BASE_URL` | 开发环境 `ws://127.0.0.1:8080` | 队伍群聊 WebSocket 基线 |
| `VITE_PROXY_TARGET` | `http://127.0.0.1:8080` | Vite 开发代理目标 |

图片统一经 `SmartImage` 渲染，`resolveAssetUrl()` 会把后端返回的 `/assets/...` 与 `/uploads/...` 拼成 `http://127.0.0.1:8080` 下的完整地址；网络失败或图片缺失时自动降级为品牌渐变占位。

## 演示入口

- 用户 / 领队：`/login`，点击「作为漫游者进入」或「作为领队进入」，本地一键登录。
- 微信登录：`/login` 中的占位按钮，后续接入微信 AppID 与 `POST /api/auth/wechat-login` 即可。
- 管理员：`/admin/login`
  - 账号：`admin`
  - 密码：`admin123`
- 管理后台 token 存 Pinia 与 localStorage，独立路由守卫与角色菜单。

## 页面清单

### 用户端

| 路由 | 功能 |
| --- | --- |
| `/` | 品牌 Hero、个性化推荐与推荐理由、热门榜单、主题入口、路线卡片、社区预览 |
| `/routes` | 关键词、1/3/5km、时长、难度、主题筛选、城市筛选与分页 |
| `/routes/:id` | 封面、途经点地图、距离/时长/卡路里、收藏、分享海报、一键导航、发起组队、打卡入口、相关动态 |
| `/teams` | 组队大厅、状态/城市筛选、队伍卡片与余位 |
| `/teams/create` | 路线选择、集合时间地点、人数、介绍、信用契约金说明 |
| `/teams/:id` | 队伍详情、成员、入队申请审批、互评、开始/结束、退队、解散、信用档案 |
| `/teams/:id/chat` | WebSocket 队伍群聊，支持文本/图片、历史消息与 HTTP 兜底 |
| `/community` | 动态流、话题筛选、图文发布、点赞、转发 |
| `/community/:id` | 动态详情、评论、点赞、转发、举报、关联路线 |
| `/footprints` | ECharts 足迹散点 + 路线连线，无底图坐标系兜底，路线列表与漫游统计 |
| `/checkin/:routeId` | 到点打卡、50m 校验、浏览器定位与演示定位、进度与点位列表 |
| `/profile` | 个人主页、信用分/等级/冻结、兴趣标签、统计、收藏/队伍/动态、通知、优惠券、会员、实名与注销入口 |
| `/coupons` | 我的券与附近可领券、券码、模拟核销 |
| `/membership` | 会员套餐、权益说明、模拟支付与订单结果 |

### 管理后台

| 路由 | 功能 |
| --- | --- |
| `/admin/login` | 管理员账号登录，演示账号快速填充 |
| `/admin/dashboard` | 汇总卡片、7/30 日趋势、打卡热力散点、业务漏斗、推荐转化、成团率、核销率 |
| `/admin/users` | 搜索、角色/状态筛选、封禁/解封、信用分干预、用户详情 |
| `/admin/posts` | 动态审核列表、通过、驳回、下架、内容预览 |
| `/admin/reports` | 举报工单列表、处理结果、信用扣减 |
| `/admin/routes` | 官方路线库、搜索/筛选、新增/编辑、动态途经点编辑、上下架 |
| `/admin/teams` | 组队状态监控、异常干预、强制解散 |
| `/admin/merchants` | 商家列表、新增/编辑、暂停/恢复合作 |
| `/admin/coupons` | 券模板列表、新增/编辑、停用/启用 |
| `/admin/settlements` | 按商家/状态筛选结算单、生成结算、标记已结算 |
| `/admin/algorithm` | CF/兴趣/距离/热度权重滑块、预设方案、归一化、候选集参数 |
| `/admin/permissions` | RBAC 角色说明、权限矩阵、审计日志 |

管理后台菜单按角色 `ADMIN / OPERATOR / AUDITOR` 过滤，路由 `meta.roles` 与服务端接口权限一致：运营不显示内容审核和举报；算法配置仅超级管理员可见；敏感操作写入审计日志。

## 工程结构

```text
frontend/
├─ public/
│  ├─ covers/                  # 本地路线封面插画
│  └─ favicon.svg
├─ src/
│  ├─ admin/                   # 管理后台页面
│  ├─ api/                     # 按模块拆分的 API 层
│  │  ├─ request.js            # Axios 实例、统一解包、401 处理
│  │  ├─ fallback.js           # 真实请求优先、失联时本地演示降级
│  │  ├─ routes.js
│  │  ├─ teams.js
│  │  ├─ community.js
│  │  ├─ checkins.js
│  │  ├─ coupons.js
│  │  ├─ users.js
│  │  ├─ admin.js
│  │  └─ upload.js
│  ├─ components/              # AppHeader、MobileTabbar、RouteCard、StatCard、EmptyState、PostCard、ChatPanel 等
│  ├─ data/mock.js             # 完整本地演示数据（≥8 条路线、队伍、动态、商家、券）
│  ├─ layouts/                 # UserLayout、AdminLayout
│  ├─ router/index.js          # 路由表、登录/管理员守卫、角色守卫
│  ├─ stores/auth.js           # JWT、用户、管理员、401 会话清理
│  ├─ styles/                  # tokens、base、Element Plus 覆写
│  ├─ utils/                   # 格式化、资源 URL
│  ├─ views/                   # 用户端页面
│  ├─ App.vue
│  └─ main.js
├─ index.html
├─ vite.config.js
├─ pnpm-workspace.yaml
└─ package.json
```

## 设计系统

- 主色森林绿：`#1F4E3D`
- 米白底色：`#F7F3E8`
- 陶土橙点缀：`#E66A3C`
- 中文标题衬线字体回退：`Noto Serif SC / Songti SC / STSong`
- 统一 CSS 变量：颜色、圆角、阴影、动效、断点，见 `src/styles/tokens.css`
- 卡片圆角、纸感纹理、低饱和渐变与留白；移动端 375px 起完全可用
- 桌面顶部导航 + 移动底部 Tabbar；后台独立侧边栏与移动抽屉
- Element Plus 通过主题变量和组件覆写融入品牌，而非默认模板观感

## API 约定与降级策略

- 所有 REST 请求通过 `src/api/request.js`，自动附加 `Authorization: Bearer <JWT>`。
- 统一解包 `{ code, message, data }`，仅 `code = 0` 视为成功。
- 401：非公开接口会清理用户/管理员会话并广播 `citywalk:unauthorized`，路由守卫跳转对应登录页；公开接口遇到未授权时保留匿名浏览并降级。
- 页面数据请求优先真实后端；网络异常、500 或公开接口暂时未放行时使用 `src/data/mock.js` 的本地演示数据，保证首页和核心页面可直接演示。
- 模块 API 已兼容后端常见字段差异：`durationMin/durationMinutes/duration`、`distanceKm/distance`、嵌套 `user/leader/route`、`readFlag/read`、`creditScore/credit` 等。
- 上传：`POST /api/upload`（multipart `file`），网络失败时用 `URL.createObjectURL` 预览兜底。

## WebSocket

聊天地址：`ws://127.0.0.1:8080/ws/chat?token=JWT&teamId=ID`

- 消息体：`{ type: 'text' | 'image', content }`
- 服务端广播字段：`senderId, senderName, type, content, createdAt`
- 断线后显示「离线演示」并自动尝试重连；发送侧使用 `POST /api/teams/{id}/messages` HTTP 兜底。

## 仍需后端补齐/联调

1. **公开接口放行**：当前后端 Security 配置将路线推荐、热门、检索、社区流等匿名浏览接口也设为需登录，未登录时前端会降级展示演示内容；建议把公开 GET 接口加入 `permitAll`。
2. **图片静态资源**：确认 `/assets/**` 与 `/uploads/**` 在 8080 可访问，生产环境可通过 `VITE_ASSET_BASE_URL` 指向 CDN 或网关。
3. **数据大屏热力图**：`/api/admin/dashboard/heatmap` 仍需后端修复 500；前端已有降级数据，不影响展示。
4. **微信登录与分享海报**：目前为占位按钮与小程序码占位，需配置 AppID/AppSecret 与小程序码生成服务。
5. **短信与实名认证**：演示验证码固定 `123456`；生产需接入短信服务、证件脱敏与合规校验。
6. **支付与结算**：会员支付与优惠券核销均为本地模拟，生产需接微信支付回调与财务打款状态。
7. **WebSocket 鉴权与心跳**：建议后端补充 token 过期处理、心跳、历史消息分页和图片消息大小限制。
8. **接口字段统一**：前端已做兼容层，但建议后端最终按 `API_CONTRACT.md` 固定分页、字段与状态机，减少双端字段映射。

## 构建验收

```text
pnpm install  ✓
pnpm build    ✓
```

交付前已用 Chrome Headless 对用户端、管理后台全部主要路由进行冒烟验证，并检查 375px 视口无横向溢出、底部导航正常。
