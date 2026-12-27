# 答辩 PPT 更新记录（2026-12-28）

## 结论

原 `docs/答辩PPT_巷游CityWalk.pptx` 是 2026-12-27 16:49 的 18 页版本，只更新到第三轮，
**没有包含** 12-27 下午的「内容审核 / 电脑端网站 / 商家端 / 附近券」以及 20:00 后的 CORS 白屏、弹窗与海报修复。

现已重新生成 22 页版本（`docs/答辩PPT_巷游CityWalk.pptx`，3,716,594 B）并同步导出 22 页 PDF
（`docs/答辩PPT_巷游CityWalk.pdf`，2,822,743 B）。

## 新增的 4 页（第 11–14 页）

| 页 | 标题 | 内容 |
|---|---|---|
| 11 | 电脑端网站：同域 Vue + 11 个菜单的管理后台 | 009 把 frontend/dist 并入 Spring static + SPA fallback；011/012 修 CORS 与静态资源 401 → 默认域名直接打开就是网站；截图 39 首页 + 31 管理后台大屏；提 `/admin` 11 个菜单、登录页底部双入口、/admin/posts 二次审核、/admin/users 账号管理 |
| 12 | 商家端：网页上给小程序发一张「会跳转」的券 | 独立 /merchant 入口 + MERCHANT 角色，截图 28 工作台 / 29 优惠券管理 / 30 新增券弹窗；商家身份 `luckin / luckin123`；`/api/merchant/**` 7 个端点；jumpAppId · jumpPath · claimRadiusM；结算对账 |
| 13 | 内容安全：本地 DFA + 腾讯云 TMS 双重审核 | PostService.create()/comment() → DFA → TMS TextModeration → PASS/REVIEW/BLOCK → PENDING → /admin/posts；环境变量与 `contentModerationConfigured=false` 当前状态；截图 32 |
| 14 | 附近福利：定位 1km 内，右上角滑入一张瑞幸券 | 4 张截图 23–26：右上角滑入 → 领取 → 我的券包 → 券码弹窗 → wx.navigateToMiniProgram(wx21c7506e98a2fe75)；附定位/接口/半径参数 |

## 既有页更新

- 第 1 页封面：`小程序 · 管理后台 · 商家端 · 云托管`（补商家端/管理后台）。
- 第 2 页目录：04 → 「界面巡礼与新增」；05 → 「四轮迭代 · 云托管 012」。
- 第 5 页架构：Vue 3 Web 双端（/admin 管理后台 + /merchant 商家端）；部署 → springboot-ylwq-012。
- 第 6 页 PLUS：加「商家端 · 附近券弹窗」「腾讯云 TMS 内容审核」。
- 第 10 页商业化：商家合作加商家端；运营后台 /admin 11 个菜单、DFA+腾讯云TMS；7 个→11 个。
- 第 15–19 页：原 11–15 页界面巡礼整体后移并重新编号（1/5–5/5 未变）。
- 第 20 页测试：全周期 19 页面 · 4 轮迭代 · 0 白屏，40 张截图；修复清单换成本轮代表性 8 条。
- 第 21 页云端部署：版本链 005→008→009→010→011→012，线上 012；本轮 Web 新能力 + 全量验收。
- 第 22 页总结：40 张截图、4 轮迭代、云托管 012。

## 版式检查

- 22 页全部由 `python-pptx` 生成；另用 LibreOffice 渲染抽查：第 1、2、5、6、10、11–19、20–22 页无溢出/遮挡；第 13 页标题/副标题缩短后已复位，第 14 页副标题缩短为一行。
- 生成脚本：`.work/build_defense_pptx.py`（旧版备份 `.work/build_defense_pptx_v1_backup.py`）。
- 旧版 18 页被覆盖更新，旧版保留在 Git 前一个提交中。
