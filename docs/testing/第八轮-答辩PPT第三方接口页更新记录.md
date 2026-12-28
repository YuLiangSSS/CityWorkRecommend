# 第八轮：答辩 PPT「第三方接口全景」页更新记录

日期：2026-12-28 13:05　｜　文件：`docs/答辩PPT_巷游CityWalk.pptx`（23 页）／`同名 PDF`（23 页）

## 一、背景与用户纠正

用户指出：小程序测试时可以直接用腾讯地图，不能把「腾讯位置服务」写成仅预留。

核实源码（2026-12-28）后确认：**腾讯位置服务确实是已用能力**——微信小程序的原生 `<map>` 组件与
`wx.openLocation / wx.chooseLocation / wx.getLocation` 都使用微信内嵌的腾讯地图能力，**无需单独申请 Key**。
- `<map>` 组件 3 个页面：`pages/routes/detail.wxml:87`（路线详情，marker+polyline）、`pages/checkin/checkin.wxml:43`（路线打卡）、`pages/footprints/footprints.wxml:39`（我的足迹）
- `wx.openLocation` 5 处：checkin.js:330、footprints.js:152、routes/detail.js:218、routes/detail.js:246、teams/detail.js:335
- `wx.chooseLocation` 1 处：teams/create.js:157；`wx.getLocation` 2 处：checkin.js:106、index.js:193
- app.json 已声明 getLocation / chooseLocation 权限；`TENCENT_MAP_KEY` 只是后续 WebService（逆地理编码/更精细围栏）扩展预留，`mapConfigured=false` 不代表原生腾讯地图不可用。

## 二、新增第 15 页「第三方接口全景」

标题：**第三方接口全景：已用 2 · 可配置 4 · 预留 1 类**
副题：不是「写了文档就算接」：每条都有代码入口、配置开关、失败降级；配置状态由 GET /api/meta/app 实时返回。

- **已用能力 2 类**：
  1. **腾讯云数据万象（CI）内容审核**（已配置在线）：文本 `text/auditing → createAuditingTextJobs`、图片 `image/auditing → batchImageAuditing`；Result 0→PASS/1→BLOCK/2→REVIEW → PENDING → /admin/posts；CAM 子账号 citywalk-moderation·QcloudCIFullAccess·ap-shanghai·bucket 7265…；cos_api:5.6.246；configured=true。
  2. **腾讯位置服务（微信小程序内嵌腾讯地图，免 Key）**：`<map>` 3 页（路线详情 marker+polyline、路线打卡、我的足迹）、`wx.openLocation` 5 处、`wx.chooseLocation` 1 处、`wx.getLocation` 2 处、app.json 已声明权限；`TENCENT_MAP_KEY` 仅为 WebService 扩展预留（mapConfigured=false）——原生腾讯地图直接用。
- **已写代码·配环境变量即启用 4 类（当前 false→兜底）**：
  - 微信登录 `api.weixin.qq.com/sns/jscode2session` → AuthService.wechatLogin（未配→dev-login）
  - 微信订阅消息 `cgi-bin/token → cgi-bin/message/subscribe/send` → WechatSubscribeService · 3 模板
  - 阿里云 OSS `aliyun-sdk-oss putObject → 30天签名URL` → OssStorageService（未配→本地/uploads）
  - Spug 短信 `POST push.spug.cc/sms/<TEMPLATE_CODE>` → SmsService（未配→演示验证码123456）
- **明确预留 1 类**：微信支付 `WECHAT_PAY_*`（当前 payMode=MOCK）。
- 底部工程化：`isConfigured()` 开关→无密钥自动 fallback；RestTemplate connect12s/read20s；`/api/meta/app` 实测 contentModerationConfigured=true、适配器 false。
- 备注：`docs/API_KEYS.md` 第 31–39 行同步改为「腾讯位置服务已由微信原生 map/定位 API 实际使用，免 Key；TENCENT_MAP_KEY 只是扩展预留」。

## 三、页序变化

加入后总 23 页：1–14 页不变；**15 = 第三方接口全景（新）**；原 15–19 界面巡礼 → 16–20；原 20 测试 → 21；原 21 部署 → 22；原 22 总结 → 23。
构建时以 `chrome(... 15)`……`chrome(... 23)` 顺号并已渲染抽查（第15页无溢出）。

## 四、校验

- `python-pptx`：23 slides（原22＋1），`docs/答辩PPT_巷游CityWalk.pdf` 23 pages（2,981,651 B）。
- 渲染：第15页（110dpi）检查无文字溢框；16–23 页页码对。
- 相关文件：`docs/答辩PPT_巷游CityWalk.pptx` / `.pdf`、`docs/API_KEYS.md`、`docs/testing/测试报告.md`。
