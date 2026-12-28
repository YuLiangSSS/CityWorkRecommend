# GitHub 仓库与微信云托管自动部署流水线

日期：2026-12-28

## 仓库

- 地址：<https://github.com/YuLiangSSS/CityWorkRecommend>
- 本地 remote：`origin = https://github.com/YuLiangSSS/CityWorkRecommend.git`
- 分支：`master`（本地与 `origin/master` 已建立跟踪）
- 已推送全部历史提交（60 个）以及验证用的空提交 `ac3a673 ci: verify GitHub-triggered CloudRun pipeline`（当前 HEAD）。
- 仓库为空仓库开始，`git push -u origin master` 成功；`git ls-remote origin` 可看到 `refs/heads/master ac3a673...`。

## 微信云托管 流水线配置（服务设置 → 流水线）

| 配置项 | 值 |
|---|---|
| 代码源 | GitHub |
| 代码仓库 | `YuLiangSSS/CityWorkRecommend` |
| 分支 | `master` |
| 目标目录 | `backend` |
| 端口 | `8080` |
| Dockerfile 文件 | 有；名称 `Dockerfile`（即 `backend/Dockerfile`） |
| 推送触发 | 已勾选「推送到 master 时触发流水线」 |
| 企业微信群通知 | 未开启 |

首次授权：点「点击授权」弹出 GitHub OAuth 页面（cloudbaserun 请求访问 YuLiangSSS 账号），已按用户确认完成 GitHub Mobile sudo 验证后授权成功；
代码仓库下拉读到了账号下仓库。

## 验证：一次真实的 GitHub push 自动部署

1. 2026-12-28 13:46:09 推空提交到 `origin/master`：
   `ac3a673 ci: verify GitHub-triggered CloudRun pipeline`
2. 微信云托管 → 部署发布 页面顶部出现「**流水线部署中...**」，自动生成版本 `springboot-ylwq-015`，备注即提交 message。
3. 构建完成：线上版本 **springboot-ylwq-015**，**服务正常**，1 个实例；
   发布方式列显示仓库图标 + `YuLiangSSS/CityWorkRecommend`（不再是「本地上传」），
   发布时间 2026-12-28 13:46:09。`/api/meta/app` 正常（contentModerationConfigured=true）。
4. 结论：以后只要 `git push origin master`，微信云托管自动构建并发布；不用再本地上传 zip。

## 以后怎么发版

```bash
git add -A
git commit -m "your message"
git push origin master
# → 微信云托管 服务设置→流水线 自动构建 → 部署发布出现新版本 → 线上生效
```

- 生产发布前应去掉验证用的空提交吗？不需要：空提交不改文件、无副作用；它只是让流水线跑通的一次性触发。
- 流水线构建上下文是仓库的 `backend` 目录：其中必须有 `Dockerfile`、`pom.xml`、`settings.xml`、`src/`（都有）。
- 若只改文档仍会触发一次 rebuild（push 到 master 的整条流水线都会跑）——虽无代码变化，属正常行为；不想要可改「推送触发」的指定分支/关闭。

## 2026-12-28 21:41 更新：第二轮自动部署验证

- 推送 `5ecd486..f455bb8` 到 `origin/master` 后，微信云托管流水线自动构建并发布 **springboot-ylwq-017**（2026-12-28 21:41:37，1 实例，服务正常）。
- 版本备注：`docs: bring defense PPT up to date for round 16 (30 pages)`；截图 `docs/testing/screens/79-cloudrun-017.png`。

## 2026-12-28 22:02 更新：TENCENT_MAP_KEY 环境变量 → 018

- 在微信云托管「服务设置 → 环境变量」新增 `TENCENT_MAP_KEY`（本地 application-local.yml 的腾讯位置服务 Key）并保存，触发 `server config change` 自动发布 **springboot-ylwq-018**（22:02:29，1 实例服务正常）。
- 验证：`GET /api/meta/app` → `mapConfigured=true`、`mapKey` 已下发；管理端腾讯地图选点可用。截图 `docs/testing/screens/80-cloudrun-018-mapkey.png`。

## 2026-12-29 03:36 更新：管理后台字号修复上线 → 019

- 推送 `2b82b1a fix(admin): enlarge admin typography and sync built static assets` 到 master，自动发布 **springboot-ylwq-019**（2026-12-29 03:36:33，1 实例服务正常）。
- 同次将 `frontend/dist` 全量同步到 `backend/src/main/resources/static`（新 index `index-BsrSXjQq.js`），新增 `pnpm run build:static`。验证：线上 `/admin/dashboard` 返回新 index；`/api/meta/app` mapConfigured=true。

## 2026-12-29 04:02 更新：账号退出登录与商家入口修复上线 → 020

- 推送 `67cea15 fix(auth): restore user-side logout for admin and merchant accounts` → 微信云托管自动发布 **springboot-ylwq-020**（2026-12-29 04:02:30，1 实例服务正常）。
- 线上 `/admin/dashboard` 返回新 `index-B8NlSx2v.js`；`/api/meta/app` mapConfigured=true。
