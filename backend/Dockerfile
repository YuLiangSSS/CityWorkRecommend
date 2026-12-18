# 微信云托管「手动上传代码包」用的多阶段构建镜像。
FROM maven:3.9.9-eclipse-temurin-17 AS build
WORKDIR /app
COPY settings.xml pom.xml ./
RUN mvn -B -s settings.xml dependency:go-offline
COPY src ./src
RUN mvn -B -s settings.xml -DskipTests clean package

FROM eclipse-temurin:17-jre
ENV TZ=Asia/Shanghai
WORKDIR /app
COPY --from=build /app/target/citywalk-backend.jar app.jar
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "/app/app.jar"]
