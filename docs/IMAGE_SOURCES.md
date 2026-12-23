# 图片素材来源记录

2026-12-23 将原来程序生成的扁平插画占位图全量替换为真实摄影图片。

| 用途 | 数量 | 来源 |
|---|---:|---|
| 路线封面 `miniprogram/assets/images/covers/route-1..8.jpg` / 后端 `static/assets/route-1..8.jpg` | 8 组 | Picsum Photos（https://picsum.photos，图片来自 Unsplash 摄影师，seed 前缀 `xiangyou-route-`） |
| 途经点照片 `backend/.../static/assets/spot-1..39.jpg` | 39 | Picsum Photos（seed 前缀 `xiangyou-spot-`） |
| 社区动态配图 `backend/.../static/assets/post-1..8.jpg` | 8 | Picsum Photos（seed 前缀 `xiangyou-post-`） |
| 首页/登录 Hero `hero-home.jpg` `login-hero.jpg` | 2 | Picsum Photos（seed：`xiangyou-hero-home-v`、`xiangyou-login-hero`） |
| 用户头像 `avatar-1..6.png` / `avatar-admin.png` / `avatar-default.png` | 8 | Random User Generator（https://randomuser.me/api/portraits）公开示例头像 |

说明：用户要求“去网上找真实图片，不用管对不对版”；上述图片只用于本地毕业设计演示展示，均为可公开访问的示例图库素材，不用于商业发布。原占位图备份在 `.work/image-backup-original/`（不入 Git）。新图已按各页面原尺寸裁切并压缩，整包 `backend-code.zip` 从 5.79MB 压到 1.17MB，满足云托管 2MiB 上传限制。
