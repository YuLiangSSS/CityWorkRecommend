# 第十七轮：答辩 PPT 跟进到当前项目版本（23 → 30 页）

日期：2026-12-28　｜　文件：`docs/答辩PPT_巷游CityWalk.pptx` / `docs/答辩PPT_巷游CityWalk.pdf`

## 一、原 PPT 的版本缺口

原 PPT（23 页，上次更新 13:05，内容截止「数据万象 + 腾讯云接口全景」）之后，项目又完成第九至十六轮：
管理后台可读性、悬浮按钮下移、举报自动审核 2.0 + 拉黑、我的队伍独立页、其他用户个人主页、
队内聊天语音消息、内容审核自动通过、全国 23 条路线（柳州 5 条）、VIP 自定义路线、腾讯地图 Web 选点、
GitHub → 微信云托管自动部署 017→018。旧稿中的「19 个页面」「4 轮」「40 张截图」「云托管 014」
「地图 mapConfigured=false」「审核 REVIEW/BLOCK/ERROR 全转 PENDING」等已过期。

## 二、本次更新（30 页）

新增 7 页（16–22），原 16–23 页顺延为 23–30：

| 页 | 标题 | 内容 |
|---|---|---|
| 16 | 下半场 8 轮迭代：从核心闭环，到完整体验 | 9–16 轮全景：16轮、22页、23条路线、79张截图；逐轮一句话 |
| 17 | 举报自动审核 2.0：先自动分流，人工只处理例外 | 5类可举报、BLOCK→AUTO_RESOLVED 自动处置、其余 PENDING；user_block 拉黑；5 个 report 新字段；截图60 |
| 18 | 社交体验三连：我的队伍·其他用户主页·语音聊天 | 12–14 轮三功能 + 截图65/68/70 + 关键实现（isLeader/isSelf、wx.getRecorderManager、durationMs） |
| 19 | 全国 23 条 CityWalk 路线：10 城新线 + 柳州 5 条 | 15 新路线/75 打卡点/13城筛选/官方归属；柳州5条名单；截图76 |
| 20 | VIP 自定义路线：每月 3 次额度，自动预检 + 后台复核 | 3次/月、2–12点、30km/100km 自动拒绝返还、PENDING→review、API/audit_reason；截图77/78 |
| 21 | 电脑端腾讯地图选点：点击地图，设定官方路线打卡点 | TencentMapPicker → /api/meta/app.mapKey → TMap GL JS（TMap.Map+MultiMarker）→ 点击追加 form.spots；mapConfigured=true；截图75 |
| 22 | 工程化收尾：可读性、GitHub 流水线与云托管 018 | 管理后台 268 条字号/悬浮按钮、GitHub→云托管自动部署 018、mvn/pnpm 回归 16轮22页79张 |

既有页同步：
- 封面上：22 个界面（原19）、ISSUE 016；目录 04 改 22 页面、05 改 16 轮迭代·云托管018。
- 第5页架构：小程序22页面、云托管018/GitHub自动流水线。
- 第6页功能表：PLUS 分别补「语音消息、举报自动审核、拉黑、我的队伍、其他用户主页、内容审核自动通过、全国23条路线、VIP自定义路线、GitHub流水线」；底条改 16轮22页79张。
- 第10页商业化：VIP 加自定义路线3次/月·腾讯地图选点；运营后台加举报自动审核。
- 第13页内容审核：改为自动审核 2.0 三态（PASS→PUBLISHED / BLOCK→REJECTED / REVIEW·ERROR→PENDING→待人工复核），默认已通过页签，autoReviewed。
- 第15页第三方接口：腾讯位置服务改「小程序 + Web 双端」（wx.chooseLocation 2 处；app.tencent.map-key 已配置 mapConfigured=true；Web TMap GL JS）。
- 第28页测试：22/22、16轮、79张、33/33；8 条代表性最新修复/增强。
- 第29页云端部署：版本链 012→014→015→016→017→018；最新验收（云托管控制台 22:02 实测：线上 springboot-ylwq-018，22:02:29，1实例服务正常，mapConfigured=true）。
- 第30页总结：22界面79截图、16轮、云托管018+GitHub；展望更新。

> 部署：push `5ecd486..f455bb8` 后触发 GitHub → 微信云托管流水线，线上版本由 016 自动升到 **springboot-ylwq-017**（21:41:37，截图 79）；随后在「服务设置 → 环境变量」新增 `TENCENT_MAP_KEY` 并保存 → `server config change` 自动发布 **springboot-ylwq-018**（22:02:29，1实例服务正常）→ `GET /api/meta/app` `mapConfigured=true`（截图 80）。至此云端腾讯地图 Key 也生效，无需用户再提供 Key。

## 三、校验

- `python-pptx`：30 slides；`pypdf`：PDF 30 页（3,774,544 B）；pptx 4,549,775 B。
- `document_render`（LibreOffice，110dpi）逐页抽查 1/2/5/6/10/13/15/16–22/28/29/30 无文字溢框；
  新版标题/图注已调小或缩短（第19页标题、21页标题、22页 kicker）。
- 生成脚本：`.work/build_defense_pptx.py`（更新前备份 `.work/答辩PPT_巷游CityWalk_before_round17.pptx` / `build_defense_pptx_before_round17.py`）
