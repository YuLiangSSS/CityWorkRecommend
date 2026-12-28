# 第三方接口与密钥清单

> 后端已为所有第三方能力预留接口与配置项；未配置时自动进入本地演示模式，不影响答辩演示。把下列信息按「变量名 = 值」发来即可逐项接入。

## 1. 微信小程序（登录、订阅消息）

| 项目 | 变量/配置 | 获取地址 |
|---|---|---|
| 小程序 AppID | `WECHAT_APPID`（当前测试号 `wxf8b6762727ba7160`） | https://mp.weixin.qq.com → 开发管理 → 开发设置 |
| 小程序 AppSecret | `WECHAT_SECRET` | 同上，仅生成后可见一次 |
| 入队审批订阅模板 | `WECHAT_TEMPLATE_TEAM_APPROVE` | 微信公众平台 → 订阅消息 → 我的模板 |
| 出发提醒订阅模板 | `WECHAT_TEMPLATE_TRIP_REMIND` | 同上 |
| 审核结果订阅模板（可选） | `WECHAT_TEMPLATE_AUDIT` | 同上 |
| 服务器域名 | request/socket/upload/download 合法域名 | 开发管理 → 服务器域名；本地开发可在开发者工具关闭校验 |

### 订阅消息模板怎么选

在微信公众平台「订阅消息 → 公共模板库 → **一次性订阅**」搜索并选用下面两个模板（不要选长期订阅/会员订阅），选用时勾选对应关键词，保存后在「我的模板」复制模板 ID：

1. **入队审批结果**：搜索「预约通知」，选「预约/报名」类目。建议关键词：`预约项目`（队伍名称）、`预约状态`（通过/拒绝）、`预约时间`（出发时间）、`预约地点`（集合点）、`备注`。填到 `WECHAT_TEMPLATE_TEAM_APPROVE`。
2. **出发提醒**：搜索「活动开始通知」，选「预约/报名」类目。建议关键词：`活动名称`（队伍名称）、`开始时间`、`活动地点`、`温馨提示`。填到 `WECHAT_TEMPLATE_TRIP_REMIND`。
3. 内容审核结果选「审核结果提醒」→ 填 `WECHAT_TEMPLATE_AUDIT`。

模板 ID 不是模板名称，形如 `XXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX`；用户必须在点击“申请入队/发起组队”时通过 `wx.requestSubscribeMessage` 主动授权一次，之后平台才能在该业务节点发送一次订阅消息。站内信无需授权，始终可用。

本项目已选用并写入本地配置：预约通知（模板编号 461）`gd2T6kv3Q-gz9b6iBoDy-mCjk1E3OkYF_6zXP3a5QPQ`；活动开始通知（515）`e-2a2W5PFP2CJII2cV5TXh5-1qSHRx9_VqeBaCmaFhk`；审核结果提醒（974）`g4lz93qyUlRULlCrAlphAR3rMBfuSiSRqVLNbWwtSAU`。字段映射分别为：
- 预约通知：`thing13`=队伍名称、`phrase14`=预约状态、`date3`=出发时间、`thing2`=集合地点、`thing7`=备注。
- 活动开始通知：`thing4`=队伍名称、`date3`=开始时间、`thing6`=活动地点、`thing2`=活动内容、`thing7`=温馨提示。
- 审核结果提醒：`phrase5`=审核结果、`thing27`=原因、`date7`=审核时间。

## 2. 腾讯位置服务（地图、地理围栏、逆地理编码）

| 项目 | 变量 | 获取地址 |
|---|---|---|
| WebService API Key | `TENCENT_MAP_KEY` | https://lbs.qq.com/dev/console/application/mine |
| 小程序 SDK Key（可选，若改用腾讯地图小程序 SDK） | `TENCENT_MAP_MINI_KEY` | 同上，绑定 AppID |
| 域名白名单 | `apis.map.qq.com` | 控制台 → Key 管理 → 域名白名单 |

当前实现（2026-12-28 核实）：小程序已经直接使用腾讯位置服务——微信原生 `<map>` 组件在 3 个页面（路线详情/路线打卡/我的足迹）展示 marker+polyline；`wx.openLocation` 5 处调起腾讯地图、`wx.chooseLocation` 1 处选点、`wx.getLocation` 2 处定位（`app.json` 已声明 getLocation/chooseLocation 权限）。这些是微信内嵌腾讯地图能力，**无需单独申请 Key**；`TENCENT_MAP_KEY` 仅供后续 WebService（逆地理编码/更细围栏）扩展，未配置时 `mapConfigured=false`，不影响上述原生腾讯地图。后端围栏仍用 Haversine 复核。

## 3. 阿里云 OSS（图片/视频云存储）

| 项目 | 变量 | 获取地址 |
|---|---|---|
| Endpoint | `ALIYUN_OSS_ENDPOINT` | https://oss.console.aliyun.com → Bucket → 概览 |
| Bucket | `ALIYUN_OSS_BUCKET` | 同上 |
| AccessKey ID | `ALIYUN_OSS_ACCESS_KEY_ID` | https://ram.console.aliyun.com → 用户 → AccessKey |
| AccessKey Secret | `ALIYUN_OSS_ACCESS_KEY_SECRET` | 同上 |
| 跨域设置 | 允许 `http://127.0.0.1:5173` 与小程序域名 | Bucket → 数据安全 → 跨域设置 |

当前实现：`POST /api/upload` 已统一收口；配置 OSS 后上传到 `xiang-you` Bucket，并通过 30 天有效签名 URL 返回（适合当前私有 Bucket）。如需永久公开图片，可在 OSS 控制台给 `citywalk/*` 前缀设置公共读或绑定 CDN 后改回公开 URL。

## 4. 短信验证码（Spug，个人可用）

阿里云短信个人账号无法开通，改为 Spug 推送助手的短信验证码接口。

| 项目 | 变量 | 获取方式 |
|---|---|---|
| Spug 短信验证码调用 URL | `SPUG_SMS_URL` | https://push.spug.cc → 短信验证码 → 新建模板 → 复制完整 URL |

当前实现：
- `POST /api/users/me/sms-code` 生成 6 位验证码，服务端以表单方式请求 `POST https://push.spug.cc/sms/<TEMPLATE_CODE>`，参数 `to=手机号&code=验证码`。
- 验证码 5 分钟有效；未配置 `SPUG_SMS_URL` 时保留 `123456` 本地演示验证码。
- 短信只用于手机号绑定/实名认证，队伍审批、出发提醒等使用站内信与微信订阅消息，不会每条通知都发短信。
- 原阿里云短信配置项仅保留兼容占位，本项目默认不使用。

## 5. 微信支付（VIP 模拟/真实支付）

| 项目 | 变量 | 获取地址 |
|---|---|---|
| 商户号 MchID | `WECHAT_PAY_MCH_ID` | https://pay.weixin.qq.com → 账户中心 |
| API v3 密钥 | `WECHAT_PAY_API_V3_KEY` | 账户中心 → API 安全 |
| 商户证书序列号 | `WECHAT_PAY_CERT_SERIAL` | API 安全 → 商户 API 证书 |
| 商户私钥路径 | `WECHAT_PAY_PRIVATE_KEY_PATH` | 下载的 `apiclient_key.pem` |
| 支付回调地址 | `PUBLIC_BASE_URL + /api/pay/notify` | 需公网 HTTPS 域名 |

当前实现：VIP 下单固定返回 `payMode: MOCK` 并直接生效，不需要商户号；真实支付需注册微信支付商户并配置证书后另行接入。

## 6. 数据库与缓存（可选）

| 服务 | 变量 | 本地默认 |
|---|---|---|
| MySQL 8 | `MYSQL_HOST/MYSQL_PORT/MYSQL_DB/MYSQL_USER/MYSQL_PASSWORD` | H2 文件库，无需启动 |
| Redis 7 | `REDIS_HOST/REDIS_PORT/REDIS_PASSWORD` | 连不上时自动降级内存锁/内存热榜 |

启动 MySQL + Redis：`docker compose -f deploy/docker-compose.yml up -d`
后端切换 MySQL：`java -jar citywalk-backend.jar --spring.profiles.active=mysql`

## 7. 管理后台账号（本地演示）

| 账号 | 密码 | 角色 |
|---|---|---|
| `admin` | `admin123` | 超级管理员 |
| `operator` | `operator123` | 运营专员 |
| `auditor` | `auditor123` | 内容审核员 |

> 正式部署前请修改以上默认密码，并把 `app.jwt.secret` 换成随机 64 位字符串。
