# 巷游 CityWalk API 契约（v1）

后端基线：`http://127.0.0.1:8080`，统一前缀 `/api`。前端不得硬编码除该基线外的业务地址。

## 统一响应

```json
{ "code": 0, "message": "ok", "data": {} }
```

- `code = 0` 成功；`401` 未登录/登录过期；`403` 无权限；`400` 参数或业务校验失败；`404` 不存在；`500` 服务异常。
- 受保护接口使用 `Authorization: Bearer <JWT>`。
- 公开浏览：路线推荐/热榜/检索/详情、分享海报、社区动态/评论、话题、组队大厅/队伍详情、商家和会员套餐的 GET 接口允许匿名访问；写操作、组队群聊、我的收藏与“我的”接口仍需要 JWT。
- 分页数据：`{ "records": [], "total": 0, "page": 1, "size": 10 }`。

## 认证与用户

| 方法 | 路径 | 说明 | 关键参数 |
|---|---|---|---|
| POST | `/api/auth/wechat-login` | 微信登录（无密钥时进入本地演示模式） | `code,nickname,avatar` |
| POST | `/api/auth/dev-login` | 本地演示登录 | `role`（USER/LEADER/ADMIN）, `nickname?` |
| POST | `/api/auth/admin-login` | 后台账号登录 | `username,password` |
| POST | `/api/auth/logout` | 退出登录 | — |
| GET | `/api/auth/me` | 当前用户 | — |
| PUT | `/api/users/me` | 修改昵称/头像/城市/简介 | `nickname,avatar,city,bio` |
| PUT | `/api/users/me/interests` | 保存兴趣标签 | `tags: string[]` |
| GET | `/api/users/me/interests` | 我的兴趣标签 | — |
| POST | `/api/users/me/sms-code` | 发送短信验证码（Spug；未配置时演示码 123456） | `phone` |
| POST | `/api/users/me/bind-phone` | 绑定手机号（Spug 验证码；演示模式兼容 123456） | `phone,code` |
| POST | `/api/users/me/verify` | 实名认证（演示模式） | `realName,idCard,phone,code` |
| GET | `/api/users/me/credit` | 信用分、等级、冻结分、权限 | — |
| GET | `/api/users/me/credit/logs` | 信用流水 | `page,size` |
| GET | `/api/users/{id}/profile` | 他人主页 | — |
| POST | `/api/users/me/delete` | 注销账号（匿名化） | — |
| GET | `/api/users/me/stats` | 足迹/动态/获赞/组队统计 | — |

## 兴趣标签与路线

| 方法 | 路径 | 说明 | 关键参数 |
|---|---|---|---|
| GET | `/api/meta/interests` | 可选兴趣标签 | — |
| GET | `/api/routes/recommend` | 个性化推荐（CF + 兴趣 + LBS） | `lat,lng,page,size` |
| GET | `/api/routes/hot` | 热门榜单（Redis ZSet/降级） | `limit` |
| GET | `/api/routes/search` | 组合检索 | `keyword,city,distance,duration,difficulty,tag,page,size` |
| GET | `/api/routes/{id}` | 路线详情（含途经点） | `lat,lng` |
| POST | `/api/routes/{id}/view` | 埋点：浏览 | — |
| POST | `/api/routes/{id}/favorite` | 收藏 | — |
| DELETE | `/api/routes/{id}/favorite` | 取消收藏 | — |
| GET | `/api/routes/favorites` | 我的收藏 | `page,size` |
| GET | `/api/routes/{id}/share-poster` | 分享海报数据/二维码占位 | — |
| GET | `/api/routes/{id}/checkin-state` | 当前用户打卡进度 | — |

## 组队与实时通讯

| 方法 | 路径 | 说明 | 关键参数 |
|---|---|---|---|
| GET | `/api/teams` | 组队大厅 | `status,routeId,city,page,size` |
| POST | `/api/teams` | 发起组队（冻结契约金） | `routeId,title,startTime,maxMembers,meetingPoint,meetingLat,meetingLng,description` |
| GET | `/api/teams/{id}` | 队伍详情+成员+申请 | — |
| POST | `/api/teams/{id}/join` | 申请入队 | `message` |
| GET | `/api/teams/{id}/applications` | 队长查看申请 | — |
| POST | `/api/teams/{id}/approve` | 审批 | `memberId,approve,reason?` |
| POST | `/api/teams/{id}/leave` | 主动退队 | — |
| POST | `/api/teams/{id}/dissolve` | 队长解散 | `reason` |
| POST | `/api/teams/{id}/start` | 开始行程（队长） | — |
| POST | `/api/teams/{id}/finish` | 结束行程（队长） | — |
| POST | `/api/teams/{id}/review` | 队友互评 | `targetUserId,rating,content` |
| GET | `/api/teams/{id}/reviews` | 队伍评价 | — |
| GET | `/api/teams/{id}/messages` | 历史消息 | `before,size` |
| POST | `/api/teams/{id}/messages` | 发送消息（HTTP 兜底） | `type,content` |
| WS | `/ws/chat?token=JWT&teamId=ID` | 队伍群聊；消息体 `{type,content}`；服务端广播 `{type,content,senderId,senderName,createdAt}` | — |
| GET | `/api/notifications` | 站内信 | `page,size` |
| PUT | `/api/notifications/{id}/read` | 标记已读 | — |
| PUT | `/api/notifications/read-all` | 全部已读 | — |
| GET | `/api/notifications/unread-count` | 未读数 | — |

## LBS 打卡与足迹

| 方法 | 路径 | 说明 | 关键参数 |
|---|---|---|---|
| POST | `/api/checkins` | 地理围栏打卡（≤50m） | `routeId,spotId,teamId?,lat,lng,accuracy` |
| GET | `/api/checkins/my` | 我的打卡记录 | `routeId?` |
| GET | `/api/footprints/map` | 足迹地图点位与连线 | `userId?` |
| GET | `/api/checkins/route/{routeId}/progress` | 路线打卡进度 | — |

## UGC 社区

| 方法 | 路径 | 说明 | 关键参数 |
|---|---|---|---|
| GET | `/api/posts` | 动态流 | `topic,routeId,userId,page,size` |
| POST | `/api/posts` | 发布动态（DFA 风控） | `content,images: string[],routeId?,topic?` |
| GET | `/api/posts/{id}` | 动态详情 | — |
| POST | `/api/posts/{id}/like` | 点赞/取消 | — |
| GET | `/api/posts/{id}/comments` | 评论列表 | `page,size` |
| POST | `/api/posts/{id}/comments` | 评论 | `content,parentId?` |
| POST | `/api/posts/{id}/repost` | 转发 | `comment?` |
| GET | `/api/topics` | 话题聚合 | — |
| GET | `/api/topics/{topic}/posts` | 话题下动态 | `page,size` |
| POST | `/api/reports` | 举报 | `targetType,targetId,reason,detail` |

## 商家、优惠券、会员与结算

| 方法 | 路径 | 说明 | 关键参数 |
|---|---|---|---|
| GET | `/api/merchants` | 合作商家列表 | `lat,lng,category` |
| GET | `/api/coupons/nearby` | 打卡点附近券 | `spotId,lat,lng` |
| POST | `/api/coupons/{id}/claim` | 领券 | — |
| GET | `/api/users/me/coupons` | 我的券 | `status` |
| POST | `/api/coupons/{id}/use` | 商家核销（演示） | `code` |
| GET | `/api/membership/plans` | VIP 套餐 | — |
| POST | `/api/membership/orders` | 创建模拟支付订单 | `planId` |
| GET | `/api/users/me/membership` | 会员状态 | — |

## 管理后台（均需 ADMIN 或对应权限）

| 方法 | 路径 | 说明 | 关键参数 |
|---|---|---|---|
| GET | `/api/admin/dashboard/summary` | DAU/成团率/核销率等卡片 | — |
| GET | `/api/admin/dashboard/trend` | 7/30 日趋势 | `days` |
| GET | `/api/admin/dashboard/heatmap` | 打卡热力点 | — |
| GET | `/api/admin/dashboard/funnel` | 业务漏斗 | — |
| GET | `/api/admin/dashboard/recommend` | 推荐点击/转化 | — |
| GET | `/api/admin/users` | 用户管理 | `keyword,role,status,page,size` |
| PUT | `/api/admin/users/{id}/status` | 封禁/解封 | `status` |
| POST | `/api/admin/users/{id}/credit` | 信用分干预 | `delta,reason` |
| GET | `/api/admin/routes` | 官方路线库 | `keyword,status,page,size` |
| POST | `/api/admin/routes` | 新增路线 | 路线对象 |
| PUT | `/api/admin/routes/{id}` | 修改路线 | 路线对象 |
| PUT | `/api/admin/routes/{id}/status` | 上下架 | `status` |
| GET | `/api/admin/posts` | 内容审核工单 | `status,page,size` |
| PUT | `/api/admin/posts/{id}/audit` | 审核 | `status,reason` |
| GET | `/api/admin/reports` | 举报工单 | `status,page,size` |
| PUT | `/api/admin/reports/{id}/handle` | 处理举报 | `result,creditDelta,status` |
| GET | `/api/admin/teams` | 组队活动监控 | `status,page,size` |
| POST | `/api/admin/teams/{id}/intervene` | 异常干预/强制解散 | `action,reason` |
| GET | `/api/admin/merchants` | 商家库 | `keyword,page,size` |
| POST | `/api/admin/merchants` | 商家入库 | 商家对象 |
| PUT | `/api/admin/merchants/{id}` | 修改商家 | 商家对象 |
| GET | `/api/admin/coupons` | 券模板 | `merchantId,page,size` |
| POST | `/api/admin/coupons` | 新增券模板 | 券对象 |
| PUT | `/api/admin/coupons/{id}` | 修改/上下架 | 券对象 |
| GET | `/api/admin/settlements` | 对账结算 | `merchantId,status,page,size` |
| POST | `/api/admin/settlements/generate` | 生成结算单 | `merchantId,start,end` |
| PUT | `/api/admin/settlements/{id}/pay` | 标记已结算 | — |
| GET | `/api/admin/configs` | 系统/算法配置 | — |
| PUT | `/api/admin/configs` | 保存算法权重 | `{key:value}` |
| GET | `/api/admin/audit-logs` | 操作审计 | `page,size` |

## 演示账号

- 用户：`/api/auth/dev-login` 传 `role=USER` 或 `role=LEADER`，无需密码。
- 管理员：`admin / admin123`（仅本地演示数据）。
- 短信验证码：`123456`（未配置阿里云短信时）。
- 微信登录：未配置 AppSecret 时 `code` 直接映射为本地 OpenID。

## 前端约定

- 小程序 API 基线在 `miniprogram/utils/config.js`，开发默认 `http://127.0.0.1:8080/api`。
- Web API 基线读取 `VITE_API_BASE_URL`，默认 `/api`，Vite 代理到 `http://127.0.0.1:8080`。
- 图片上传统一 `POST /api/upload`（multipart `file`）返回 `{url}`；开发期存储至后端 `uploads/`，配置 OSS 后切换。
- 接口返回的图片相对路径以 `/assets/`（内置演示素材）或 `/uploads/`（用户上传）开头，前端展示时必须拼成 `http://127.0.0.1:8080` + 路径（注意不是 `/api` 前缀），例如 `http://127.0.0.1:8080/assets/route-1.jpg`。
- 日期时间：`yyyy-MM-dd HH:mm:ss`；经纬度 WGS84/GCJ-02 由腾讯地图前端负责转换。
