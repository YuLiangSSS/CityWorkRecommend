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
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.Statement;
import java.time.LocalDateTime;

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
            ensureExtraRoutes(connection);
            refreshDemoTeamTimes(connection);
        }
    }

    /**
     * 已有库增量补齐 2026-12-28 新增的全国/柳州路线（id 9-23），只跑一次。
     */
    private void ensureExtraRoutes(Connection connection) throws Exception {
        long extra = 0;
        try (Statement statement = connection.createStatement();
             ResultSet rs = statement.executeQuery("SELECT COUNT(*) FROM cw_route WHERE id >= 9")) {
            if (rs.next()) extra = rs.getLong(1);
        }
        if (extra == 0) {
            EncodedResource data = new EncodedResource(new ClassPathResource("db/data-extra-routes.sql"), StandardCharsets.UTF_8);
            ScriptUtils.executeSqlScript(connection, data);
            log.info("Extra citywalk routes initialized (ids 9-23)");
        }
    }

    /**
     * 演示队伍使用固定日期，时间一过就会被定时任务自动判成“已结束”，导致组队大厅里没有可加入的队伍。
     * 每次启动把 4 支演示队伍的时间重新对齐到“当前时间附近”，保证演示始终有 招募中/进行中/已结束 三种状态。
     */
    private void refreshDemoTeamTimes(Connection connection) throws Exception {
        LocalDateTime now = LocalDateTime.now().withSecond(0).withNano(0);
        Object[][] schedule = {
                {1L, now.plusDays(2).withHour(9).withMinute(0)},
                {2L, now.minusHours(1)},
                {3L, now.minusDays(3)},
                {4L, now.plusDays(5).withHour(8).withMinute(30)}
        };
        try (PreparedStatement ps = connection.prepareStatement("UPDATE team SET start_time = ? WHERE id = ?")) {
            for (Object[] row : schedule) {
                ps.setObject(1, row[1]);
                ps.setLong(2, (Long) row[0]);
                ps.addBatch();
            }
            ps.executeBatch();
        }
        log.info("Demo team times refreshed for demo");
        // 演示队伍三态固定：1/4 招募中，2 进行中，3 已结束（配合 TeamService 跳过自动流转，跨天也不会跑偏）
        try (Statement st = connection.createStatement()) {
            st.executeUpdate("UPDATE team SET status='RECRUITING', current_members=3, max_members=6, reminder_sent=FALSE WHERE id=1");
            st.executeUpdate("UPDATE team SET status='ONGOING', current_members=4, max_members=5, reminder_sent=FALSE WHERE id=2");
            st.executeUpdate("UPDATE team SET status='FINISHED', current_members=2, max_members=4 WHERE id=3");
            st.executeUpdate("UPDATE team SET status='RECRUITING', current_members=1, max_members=5, reminder_sent=FALSE WHERE id=4");
        }
        log.info("Demo team statuses reset for demo");
    }
}
