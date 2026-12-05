package com.xiangyou.citywalk;

import org.mybatis.spring.annotation.MapperScan;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.autoconfigure.security.servlet.UserDetailsServiceAutoConfiguration;
import org.springframework.scheduling.annotation.EnableScheduling;

@EnableScheduling
@SpringBootApplication(exclude = UserDetailsServiceAutoConfiguration.class)
@MapperScan("com.xiangyou.citywalk.mapper")
public class CityWalkApplication {
    public static void main(String[] args) {
        configureSystemProxy();
        SpringApplication.run(CityWalkApplication.class, args);
    }

    /**
     * 本地开发机可能通过 HTTP_PROXY/HTTPS_PROXY 访问外网；JDK 原生 HTTP 客户端不会自动读取这两个环境变量。
     * 这里做一次无害的桥接，未配置代理时完全不改变行为。
     */
    private static void configureSystemProxy() {
        String value = System.getenv("HTTPS_PROXY");
        if (value == null || value.isBlank()) {
            value = System.getenv("HTTP_PROXY");
        }
        if (value == null || value.isBlank()) {
            return;
        }
        try {
            java.net.URI uri = java.net.URI.create(value);
            if (uri.getHost() == null || uri.getPort() <= 0) {
                return;
            }
            System.setProperty("https.proxyHost", uri.getHost());
            System.setProperty("https.proxyPort", String.valueOf(uri.getPort()));
            System.setProperty("http.proxyHost", uri.getHost());
            System.setProperty("http.proxyPort", String.valueOf(uri.getPort()));
            String noProxy = System.getenv("NO_PROXY");
            if (noProxy != null && !noProxy.isBlank()) {
                System.setProperty("http.nonProxyHosts", noProxy.replace(",", "|"));
            }
        } catch (Exception ignored) {
        }
    }
}
