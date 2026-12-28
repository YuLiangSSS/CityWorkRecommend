# 第十六轮：全国路线扩展 + 柳州路线 + VIP 自定义路线（含腾讯地图）

日期：2026-12-28

## 一、新增全国 CityWalk 路线 + 柳州路线

- `cw_route` 新增 15 条路线（id 9–23）：北京·什刹海胡同慢行、南京·秦淮河老城南、成都·少城烟火慢行、西安·城墙根旧时光、厦门·沙坡尾老厦门、青岛·八大关红瓦线、苏州·平江路古城水巷、重庆·山城步道十八梯、广州·西关骑楼寻味、大理·古城洱海慢行、柳州·柳东新区滨江生态公园漫游、柳州·772彩虹街觅食、柳州·窑埠古镇百里柳江夜色、柳州·柳侯公园老城人文线、柳州·龙潭公园山水慢行。
- 每条 5 个打卡点，共新增 75 个 `route_spot`（id 40–114）。全部 `official=TRUE, creator_id=1`，与原有 8 条路线一致归为官方路线（共有 23 条，柳州 5 条）。
- 柳州路线覆盖用户提到的柳东新区滨江生态公园（原话“生态园”）、772 彩虹街（柳东大学城·文林路 5 号·七彩集装箱街区）；并补充窑埠古镇、柳侯公园、龙潭公园等柳州可逛地点。
- 数据落盘：`data-h2.sql` + `deploy/mysql/02-seed.sql` 追加；`deploy/mysql/06-20261228_extra_citywalk_routes.sql` 为存量库迁移；`backend/src/main/resources/db/data-extra-routes.sql` + `DemoDataInitializer.ensureExtraRoutes()` 让已有 H2 库启动时也自动补齐（id>=9 不存在才执行）。
- 前端城市筛选扩充到 13 城（`RoutesView.vue` cities、`AdminRoutesView.vue` cityOptions、UserLayout 页脚改「全国 · 城市漫步」）。

验证：`GET /api/routes/search?page=1&size=100` → total 23；柳州 5 条（19–23）；小程序列表搜索「柳州」返回 5 条（截图 76）。

## 二、VIP 自定义 CityWalk 路线

### 规则（自定）

- VIP 会员每月 **3 次**自定义路线额度（`CustomRouteService.MONTHLY_QUOTA=3`）；`quota` = 3 − 当月本人 `official=false` 且 status ≠ REJECTED 的路线数。**自动拒绝/管理员驳回的路线不计入，次数自动返还**；非 VIP 不可提交。
- 提交 `POST /api/custom-routes`（body: title, subtitle, city, description, difficulty, durationMin, distanceKm, calories, tags, coverUrl, spots[{name,address,lat,lng,description}]）。
- 校验：至少 2 个、最多 12 个打卡点；经纬度必填；`第N个打卡点不在中国境内`、`相邻点相距 > 30km`、`全程 > 100km`、敏感词/文本审核 BLOCK 等 -> 直接 `status=REJECTED`（`auditReason` 写明原因），响应 message 提示「本次不消耗次数，已自动返还」。
- 自动预检通过 -> `status=PENDING`，`auditReason=自动预检通过，待人工复核`，进入管理后台「官方路线库」复核。
- 管理员：`POST /api/admin/routes/{id}/review`，`{approve:true|false, reason}`；通过 → PUBLISHED（用户自定义仍是 official=false，进入公开检索）；驳回 → REJECTED，通知用户并返还次数。
- 新增 `cw_route.audit_reason` 字段（`schema-h2.sql`、`01-schema.sql`、`07-20261228_custom_route.sql`）；`AdminService.routeAdminView` 加 `auditReason/creatorId/creatorName/createdAt`，`AdminService.routes` 加 `official` 过滤。
- API：`GET /api/custom-routes/quota`、`GET /api/custom-routes/mine`、`POST /api/custom-routes`；`GET /api/admin/routes?official=false&status=PENDING` 可筛出自定义待审。

### 界面

- 小程序新增 `pages/routes/custom.*`（已注册 `app.json`）：顶部额度卡 → 基本信息（标题/副标题/城市/介绍/难度 picker/距离/时长/消耗/标签/封面上传）→ 打卡节点（每点「腾讯地图选点」调用 `wx.chooseLocation`，自动填名称/地址/经纬度）→ 提交 → 我的提交列表。VIP 可见表单，非 VIP 显示「自定义路线是巷游 VIP 会员专属」引导开通。
- 入口：路线列表顶部「VIP CUSTOM ROUTES 自定义一条想走的路」banner、会员页新增「自定义路线」权益卡及入口。
- Web 用户端新增 `/routes/custom`（`CustomRouteView.vue`）：可填完整表单，复用 `TencentMapPicker.vue`（TMap GL JS）地图点选，同上提交/额度；会员页增加入口。
- 管理后台 `AdminRoutesView.vue`：新增「路线来源」「待审核自定义」统计、来源筛选（官方/用户自定义）、状态筛选项「待审核（自定义）」「已驳回（自定义）」、自定义待审行的「通过/驳回」按钮（填驳回原因），列表显示来源与审核依据。
- 管理后台新增 `TencentMapPicker.vue`：从 `/api/meta/app.mapKey` 读 `app.tencent.map-key`，加载 `https://map.qq.com/api/gljs?v=1.exp&key=…`（TMap GL JS，TMap.Map/TMap.MultiMarker），点击地图即追加一个打卡点（纬度/经度填入 form.spots），显示已有 markers。当前 `application-local.yml` 的 map-key 已可用（截图 75 地图正常显示）；如换 key 需要配「Web 端域名白名单」。

### 验证结果

- `mvn -q -DskipTests compile`/`mvn test` exit 0；`pnpm build` exit 0；`node --check miniprogram/pages/routes/custom.js` 通过。
- 用户 3（周屿，VIP）：quota 初始 `{isVip:true,monthlyQuota:3,used:0,remaining:3}`。
- 提交南极→北极（lat -69.3 → 90）：`status=REJECTED, auditReason=第 1 个打卡点不在中国境内，路线不合理`，quota `used:0, remaining:3`（次数已返还）。
- 提交合法「我的柳东周末线」：`status=PENDING,id25`，`quota used:1 remaining:2`；管理员待审列表 total1 → `POST review approve` → PUBLISHED；公开搜索 total 24，`official:false` 1 条（可见）。
- 再提交，管理员驳回 → `status=REJECTED`，quota 从 used2 回到 used1（返还成功）。
- 普通用户（林小满）`isVip:false,remaining:0`；POST → `{code:403,message:自定义路线是巷游 VIP 会员专属功能，开通会员后即可体验}`。
- 测试后已恢复 `citywalk-before-custom-tests.mv.db` 快照（含 23 条路线、无测试提交）。

## 三、截图索引

| 文件 | 内容 |
|---|---|
| 73-admin-routes-23.png | 管理后台官方路线库：路线总数 23、官方路线 23、待审核自定义 0 |
| 74-admin-route-map-dialog-top.png | 新增官方路线弹窗（基础信息与途经点编辑） |
| 75-admin-route-map-picker.png | 03 · 腾讯地图选点：TMap 正常显示（杭州西湖）＋点击地图加点提示 |
| 76-liuzhou-route-list.png | 小程序搜索「柳州」：5 条柳州路线与 VIP 自定义路线入口 |
| 77-custom-route-vip.png | VIP 自定义路线表单页（3/3 次，基本信息） |
| 78-custom-route-locked.png | 非 VIP 的「自定义路线是巷游 VIP 会员专属」锁定页 |
