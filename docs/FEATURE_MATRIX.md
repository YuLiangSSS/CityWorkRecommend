# 33 项功能实现对照表

| # | 功能点 | 后端接口 | 小程序 | Web |
|---|---|---|---|---|
| 1 | 微信快捷登录 | `POST /api/auth/wechat-login` | `pages/login` | `/login` |
| 2 | 实名认证 | `POST /api/users/me/verify` | `pages/profile/edit` | `/profile` |
| 3 | 兴趣标签 | `PUT /api/users/me/interests` | `pages/onboarding` | `/profile` |
| 4 | 个人主页 | `GET /api/users/me`、`GET /api/posts?userId=` | `pages/profile/profile` | `/profile` |
| 5 | 信用分体系 | `GET /api/users/me/credit` | 个人中心信用卡 | 个人中心/后台用户管理 |
| 6 | 个性化推荐 | `GET /api/routes/recommend` | 首页猜你喜欢 | `/` 推荐区 |
| 7 | 热门榜单 | `GET /api/routes/hot` | 首页热度榜 | `/` 热门榜 |
| 8 | 多维检索 | `GET /api/routes/search` | `pages/routes/list` | `/routes` |
| 9 | 路线详情 | `GET /api/routes/{id}` | `pages/routes/detail` | `/routes/:id` |
| 10 | 收藏/分享 | `POST/DELETE /api/routes/{id}/favorite`、`/share-poster` | 详情页收藏/海报 | 详情页收藏/海报 |
| 11 | 一键导航 | 前端 `wx.openLocation`/地图链接 | 详情页导航 | 详情页地图 |
| 12 | 发起组队 | `POST /api/teams` | `pages/teams/create` | `/teams/create` |
| 13 | 组队大厅 | `GET /api/teams` | `pages/teams/index` | `/teams` |
| 14 | 入队审批 | `POST /api/teams/{id}/join`、`/approve` | `pages/teams/detail` | `/teams/:id` |
| 15 | 队伍群聊 | `WS /ws/chat`、`GET/POST /api/teams/{id}/messages` | `pages/teams/chat` | `/teams/:id/chat` |
| 16 | 状态流转/提醒 | `POST /start`、`/finish` + 定时任务 | 详情页状态条 | 详情页/后台监控 |
| 17 | 队友互评 | `POST /api/teams/{id}/review` | 详情页成员评价 | 详情页评价 |
| 18 | 解散/退出 | `POST /api/teams/{id}/leave`、`/dissolve` | 详情页 | 详情页/后台干预 |
| 19 | 违规举报 | `POST /api/reports` | 动态/队伍举报 | 动态详情举报 |
| 20 | LBS 打卡 | `POST /api/checkins` | `pages/checkin` | `/checkin/:routeId` |
| 21 | 足迹地图 | `GET /api/footprints/map` | `pages/footprints` | `/footprints` |
| 22 | 图文游记 | `POST /api/posts` | `pages/community/post` | `/community` 发布 |
| 23 | 赞/评/转 | `POST /api/posts/{id}/like`、`comments`、`repost` | 社区详情 | `/community/:id` |
| 24 | 话题聚合 | `GET /api/topics`、`/topics/{topic}/posts` | 社区 tabs | 社区话题筛选 |
| 25 | DFA 敏感词 | `DfaFilter` → 动态 `PENDING` | 发布提示 | 后台审核工单 |
| 26 | 内容防刷 | `PostService` 频率/重复校验 | 发布提示 | 后台审核 |
| 27 | RBAC | `SecurityConfig` + `@PreAuthorize` | — | 后台角色菜单 |
| 28 | 用户/信用管理 | `/api/admin/users/*` | — | `/admin/users` |
| 29 | UGC 审核 | `/api/admin/posts/*` | — | `/admin/reviews` |
| 30 | 官方路线库 | `/api/admin/routes/*` | — | `/admin/routes` |
| 31 | 组队监控 | `/api/admin/teams/*` | — | `/admin/teams` |
| 32 | 推荐参数 | `/api/admin/configs` | — | `/admin/settings` |
| 33 | 数据看板 | `/api/admin/dashboard/*` | — | `/admin` |

## 额外实现

- 组队契约金、24 小时退队违约、信用分低于 80 禁止发起、VIP 无限组队。
- 路线浏览/收藏/打卡行为埋点，驱动协同过滤。
- 商家库、CPS 优惠券、VIP 模拟支付、结算单生成/标记结算。
- 站内信、WebSocket 实时通讯、图片上传、操作审计、异地登录提醒。
- 热门榜单 Redis ZSet（不可用时自动内存降级）。
- Spring Cloud Gateway + Nacos 可选模块，见 `gateway/README.md`。
