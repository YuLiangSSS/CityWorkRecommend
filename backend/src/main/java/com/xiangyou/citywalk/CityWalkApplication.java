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
        SpringApplication.run(CityWalkApplication.class, args);
    }
}
