package com.xiangyou.citywalk.config;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.io.ClassPathResource;
import org.springframework.core.io.support.EncodedResource;
import org.springframework.jdbc.datasource.init.ScriptUtils;
import org.springframework.stereotype.Component;

import javax.sql.DataSource;
import java.nio.charset.StandardCharsets;
import java.sql.Connection;
import java.sql.ResultSet;
import java.sql.Statement;

/**
 * 仅在演示数据库为空时导入种子数据，避免应用重启后重复插入打卡、评论、动态等无主键演示记录。
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class DemoDataInitializer implements ApplicationRunner {

    private final DataSource dataSource;

    @Value("${app.demo-mode:true}")
    private boolean demoMode;

    @Override
    public void run(ApplicationArguments args) throws Exception {
        if (!demoMode) {
            return;
        }
        try (Connection connection = dataSource.getConnection()) {
            long count = 0;
            try (Statement statement = connection.createStatement();
                 ResultSet rs = statement.executeQuery("SELECT COUNT(*) FROM app_user")) {
                if (rs.next()) {
                    count = rs.getLong(1);
                }
            }
            if (count == 0) {
                EncodedResource data = new EncodedResource(new ClassPathResource("db/data-h2.sql"), StandardCharsets.UTF_8);
                ScriptUtils.executeSqlScript(connection, data);
                log.info("Demo data initialized from db/data-h2.sql");
            }
        }
    }
}
