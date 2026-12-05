package com.xiangyou.citywalk.config;

import org.springframework.boot.autoconfigure.condition.ConditionalOnMissingBean;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.scheduling.concurrent.ThreadPoolTaskScheduler;
import org.springframework.web.client.RestTemplate;

import java.net.InetSocketAddress;
import java.net.Proxy;
import java.net.URI;

@Configuration
public class AppConfig {
    @Bean
    @ConditionalOnMissingBean
    public RestTemplate restTemplate() {
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(12000);
        factory.setReadTimeout(20000);
        String proxyValue = System.getenv("HTTPS_PROXY");
        if (proxyValue == null || proxyValue.isBlank()) {
            proxyValue = System.getenv("HTTP_PROXY");
        }
        if (proxyValue != null && !proxyValue.isBlank()) {
            try {
                URI uri = URI.create(proxyValue);
                if (uri.getHost() != null && uri.getPort() > 0) {
                    factory.setProxy(new Proxy(Proxy.Type.HTTP, new InetSocketAddress(uri.getHost(), uri.getPort())));
                }
            } catch (Exception ignored) {
            }
        }
        return new RestTemplate(factory);
    }

    @Bean
    public ThreadPoolTaskScheduler taskScheduler() {
        ThreadPoolTaskScheduler scheduler = new ThreadPoolTaskScheduler();
        scheduler.setPoolSize(2);
        scheduler.setThreadNamePrefix("citywalk-scheduler-");
        scheduler.setWaitForTasksToCompleteOnShutdown(true);
        return scheduler;
    }
}
