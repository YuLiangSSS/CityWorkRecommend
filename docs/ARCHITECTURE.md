# 系统架构与算法设计

## 1. 总体架构

```mermaid
flowchart LR
    MP[微信小程序\n原生框架] --> GW[API / WebSocket]
    WEB[Vue3 响应式网站] --> GW
    ADM[Web 管理后台 RBAC] --> GW
    GW --> SEC[JWT 鉴权 / 权限]
    SEC --> BIZ[Spring Boot 2.7 业务服务]
    BIZ --> MYSQL[(MySQL 8 / H2 演示)]
    BIZ --> REDIS[(Redis 热榜 / 分布式锁)]
    BIZ --> WS[WebSocket 队伍群聊]
    BIZ --> MAP[腾讯位置服务]
    BIZ --> OSS[阿里云 OSS]
    BIZ --> SMS[阿里云短信]
    BIZ --> PAY[微信支付]
```

- `backend/` 采用按业务域分层的模块化单体：controller → service → mapper → entity。后续可沿用户、路线、组队、社区、商业化五个边界拆分为 Spring Cloud 微服务，并由 Gateway/Nacos 接管路由与注册。
- `miniprogram/` 为 C 端主入口；`frontend/` 同时承载 C 端 H5 与 `/admin` 管理后台，两套端共用同一 API。
- 未配置第三方密钥时自动降级：微信登录走本地 OpenID、短信固定验证码 `123456`、支付返回 `MOCK`、OSS 上传落本地、Redis 不可用时使用内存锁与内存热榜。

## 2. 改进协同过滤推荐

传统 UserCF 在 CityWalk 场景下存在两个问题：路线-用户交互稀疏、推荐与地理位置脱节。本系统在评分层融合四类信号：

```
score(u, i) =
    w_cf   × (0.6 × UserCF(u,i) + 0.4 × ItemCF(u,i))
  + w_tag  × Jaccard(Interest(u), Tags(i))
  + w_dist × exp(-distance(u,i) / D)
  + w_hot  × Normalize(Hot(i))
```

- `UserCF`：用户-路线行为矩阵（浏览 1、收藏 2、打卡 3）上的余弦相似度。
- `ItemCF`：共同交互用户构建路线向量，计算路线间余弦相似度。
- `Jaccard`：用户兴趣标签与路线标签交集/并集。
- `distance`：用户当前位置与路线首个途经点的 Haversine 距离，指数衰减；`D` 默认 6km，可在后台调整。
- `Hot`：浏览 + 收藏×2 + 打卡×3 的归一化热度。
- 冷启动：无行为或无标签时使用 `0.5×兴趣 + 0.3×距离 + 0.2×热度`，并给出「因为你喜欢…」「距你 x km」推荐理由。
- 权重存储于 `sys_config`，后台 `/admin/settings` 可实时调整。

## 3. 组队状态机

```mermaid
stateDiagram-v2
    [*] --> RECRUITING: 创建队伍（冻结 10 信用分）
    RECRUITING --> FULL: 审批通过至满员
    RECRUITING --> ONGOING: 到达出发时间 / 队长开始
    FULL --> ONGOING: 到达出发时间 / 队长开始
    ONGOING --> FINISHED: 队长结束 / 超时自动结束
    RECRUITING --> DISSOLVED: 队长解散 / 平台干预
    FULL --> DISSOLVED: 队长解散 / 平台干预
    FINISHED --> [*]: 解冻契约金 + 履约加分 + 互评
```

- 入队审批使用 `Redis SETNX` + 数据库唯一约束双重防并发超员；Redis 不可用时自动切本地原子锁。
- 退队：出发前 24 小时内扣 5 分，其余时间仅解冻；队长解散全额解冻。
- 定时任务每分钟扫描：出发前 2 小时站内信/订阅消息提醒，到时自动开始，超时 8 小时自动结束。

## 4. 数据模型（核心表）

`app_user`、`user_interest`、`cw_route`、`route_spot`、`user_favorite`、`team`、`team_member`、`chat_message`、`checkin`、`post`、`post_like`、`post_comment`、`report`、`notification`、`merchant`、`coupon_template`、`user_coupon`、`credit_log`、`settlement`、`sys_config`、`user_route_behavior`、`team_review`、`audit_log`、`vip_order`。

## 5. 安全与风控

- Spring Security + JWT 无状态鉴权；`ROLE_USER/LEADER/ADMIN/OPERATOR/AUDITOR` 五类角色。
- 管理端接口按角色注解校验，前台菜单按角色渲染；所有管理动作写 `audit_log`。
- 实名信息仅保存姓名与脱敏身份证号，不存明文证件号；位置只用于打卡瞬时判定，不做后台持续定位。
- DFA Trie 敏感词过滤：动态/评论命中转 `PENDING`，后台工单审核；发布频率限制与重复内容校验。
- 打卡三重校验：50 米围栏、定位精度阈值（>100m 转人工复核）、途经点顺序校验。
- 信用分 100 起，低于 80 限制发起组队；冻结分与可用分分离，管理端可干预并留痕。

## 6. 目录

```
backend/      Spring Boot 后端、H2/MySQL 脚本、接口测试
frontend/     Vue3 + Element Plus 响应式 H5 + 管理后台
miniprogram/  微信原生小程序
deploy/       docker-compose、MySQL 初始化脚本
docs/         需求矩阵、API 契约、密钥清单、架构说明
```
