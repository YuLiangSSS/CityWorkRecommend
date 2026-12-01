# CityWalk Gateway / Nacos（可选）

后端主服务可以独立运行；需要展示微服务拆分时，先启动 `gateway`，由 8088 统一代理 `/api/**` 与 `/ws/**`。

```bash
# 1. 启动主服务（8080）
cd backend
mvn spring-boot:run

# 2. 启动 Gateway（8088，默认不依赖 Nacos）
cd gateway
mvn spring-boot:run
```

接入 Nacos（可选）：

```bash
# 启动 Nacos 2.x
docker run -d --name citywalk-nacos -p 8848:8848 -p 9848:9848 \
  -e MODE=standalone nacos/nacos-server:v2.5.4

# 启动网关时启用 Nacos 与 discovery locator
NACOS_ENABLED=true NACOS_ADDR=127.0.0.1:8848 mvn spring-boot:run
```

前端只需把 `VITE_API_BASE_URL` 指向 `http://127.0.0.1:8088/api`、`VITE_ASSET_BASE_URL` 指向 `http://127.0.0.1:8088`，WebSocket 指向 `ws://127.0.0.1:8088/ws/chat`。主业务仍按模块化单体部署，后续可按用户、路线、组队、社区、商业化拆成独立服务并注册到 Nacos。
