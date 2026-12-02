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

## 2. 腾讯位置服务（地图、地理围栏、逆地理编码）

| 项目 | 变量 | 获取地址 |
|---|---|---|
| WebService API Key | `TENCENT_MAP_KEY` | https://lbs.qq.com/dev/console/application/mine |
| 小程序 SDK Key（可选，若改用腾讯地图小程序 SDK） | `TENCENT_MAP_MINI_KEY` | 同上，绑定 AppID |
| 域名白名单 | `apis.map.qq.com` | 控制台 → Key 管理 → 域名白名单 |

当前实现：小程序用原生 `map` 组件展示途经点，后端用经纬度 Haversine 公式做 50 米围栏判定；配置 Key 后可替换为腾讯逆地理编码与更精细的围栏服务。

## 3. 阿里云 OSS（图片/视频云存储）

| 项目 | 变量 | 获取地址 |
|---|---|---|
| Endpoint | `ALIYUN_OSS_ENDPOINT` | https://oss.console.aliyun.com → Bucket → 概览 |
| Bucket | `ALIYUN_OSS_BUCKET` | 同上 |
| AccessKey ID | `ALIYUN_OSS_ACCESS_KEY_ID` | https://ram.console.aliyun.com → 用户 → AccessKey |
| AccessKey Secret | `ALIYUN_OSS_ACCESS_KEY_SECRET` | 同上 |
| 跨域设置 | 允许 `http://127.0.0.1:5173` 与小程序域名 | Bucket → 数据安全 → 跨域设置 |

当前实现：`POST /api/upload` 已统一收口，默认写本地 `backend/uploads/`；配置 OSS 后只需替换 `UploadController` 背后的存储适配层。

## 4. 阿里云短信（验证码、实名手机号核验）

| 项目 | 变量 | 获取地址 |
|---|---|---|
| AccessKey ID | `ALIYUN_SMS_ACCESS_KEY_ID` | https://ram.console.aliyun.com |
| AccessKey Secret | `ALIYUN_SMS_ACCESS_KEY_SECRET` | 同上 |
| 短信签名 | `ALIYUN_SMS_SIGN_NAME`（默认 `巷游`） | https://dysms.console.aliyun.com → 国内消息 → 签名管理 |
| 验证码模板 Code | `ALIYUN_SMS_TEMPLATE_CODE` | 同上 → 模板管理 |

当前实现：演示验证码固定 `123456`；生产接入后替换 `UserService.verifyCode` 的本地分支。

## 5. 微信支付（VIP 模拟/真实支付）

| 项目 | 变量 | 获取地址 |
|---|---|---|
| 商户号 MchID | `WECHAT_PAY_MCH_ID` | https://pay.weixin.qq.com → 账户中心 |
| API v3 密钥 | `WECHAT_PAY_API_V3_KEY` | 账户中心 → API 安全 |
| 商户证书序列号 | `WECHAT_PAY_CERT_SERIAL` | API 安全 → 商户 API 证书 |
| 商户私钥路径 | `WECHAT_PAY_PRIVATE_KEY_PATH` | 下载的 `apiclient_key.pem` |
| 支付回调地址 | `PUBLIC_BASE_URL + /api/pay/notify` | 需公网 HTTPS 域名 |

当前实现：VIP 下单返回 `payMode: MOCK` 并直接生效，适合答辩演示；真实支付需配置证书并接统一下单与回调验签。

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
