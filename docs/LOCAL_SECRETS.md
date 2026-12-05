# 本地密钥存放说明

真实密钥只放在本机、不进入 Git：

- 后端：`backend/config/application-local.yml`
- 前端：`frontend/.env.local`

`application.yml` 通过 `spring.config.import` 可选加载 `backend/config/application-local.yml`；该文件、`.env.local` 和 `backend/config/` 已加入 `.gitignore`。

当前本地配置文件包含（变量名，不展示值）：

- 微信小程序：`WECHAT_APPID`、`WECHAT_SECRET`
- 腾讯位置服务：`TENCENT_MAP_KEY`
- 阿里云 OSS：`ALIYUN_OSS_ENDPOINT`、`ALIYUN_OSS_BUCKET`、`ALIYUN_OSS_ACCESS_KEY_ID`、`ALIYUN_OSS_ACCESS_KEY_SECRET`
- Spug 短信：`SPUG_SMS_URL`

查看是否泄露：

```bash
git status --ignored
git grep -n "LTAI" $(git rev-list --all)
```

当前项目已通过历史作者、文件内容和 Git 元数据检查，真实姓名与密钥均未提交。
