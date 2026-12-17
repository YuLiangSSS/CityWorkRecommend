package com.xiangyou.citywalk.service;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.xiangyou.citywalk.entity.AppUser;
import com.xiangyou.citywalk.entity.Post;
import com.xiangyou.citywalk.entity.Team;
import com.xiangyou.citywalk.mapper.AppUserMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * 微信订阅消息发送。
 * 模板字段名来自用户选用模板的详情：
 * 预约通知(461) thing13/phrase14/date3/thing2/thing7；
 * 活动开始通知(515) thing4/date3/thing6/thing2/thing7；
 * 审核结果提醒(974) phrase5/thing27/date7。
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class WechatSubscribeService {

    private final RestTemplate restTemplate;
    private final ObjectMapper objectMapper;
    private final AppUserMapper userMapper;

    @Value("${app.wechat.appid:}")
    private String appid;

    @Value("${app.wechat.secret:}")
    private String secret;

    @Value("${app.wechat.subscribe.team-approve-template:}")
    private String teamApproveTemplate;

    @Value("${app.wechat.subscribe.trip-remind-template:}")
    private String tripRemindTemplate;

    @Value("${app.wechat.subscribe.audit-template:}")
    private String auditTemplate;

    private volatile String accessToken;
    private volatile long tokenExpireAt = 0L;

    private static final DateTimeFormatter WX_DATE = DateTimeFormatter.ofPattern("yyyy年M月d日 HH:mm");

    public void notifyTeamApproval(Team team, Long userId, boolean approved) {
        Map<String, Object> data = new LinkedHashMap<>();
        data.put("thing13", value(shortText(team.getTitle(), 20)));
        data.put("phrase14", value(approved ? "预约成功" : "预约失败"));
        data.put("date3", value(formatDate(team.getStartTime())));
        data.put("thing2", value(shortText(team.getMeetingPoint(), 20)));
        data.put("thing7", value(approved ? "请按时参加活动" : "队长暂未通过申请"));
        send(userId, teamApproveTemplate, "pages/teams/detail?id=" + team.getId(), data);
    }

    public void notifyTripRemind(Team team, Long userId) {
        Map<String, Object> data = new LinkedHashMap<>();
        data.put("thing4", value(shortText(team.getTitle(), 20)));
        data.put("date3", value(formatDate(team.getStartTime())));
        data.put("thing6", value(shortText(team.getMeetingPoint(), 20)));
        data.put("thing2", value("CityWalk 行程即将开始"));
        data.put("thing7", value("请提前 10 分钟到达集合点"));
        send(userId, tripRemindTemplate, "pages/teams/detail?id=" + team.getId(), data);
    }

    public void notifyAudit(Post post, Long userId, boolean approved, String reason) {
        Map<String, Object> data = new LinkedHashMap<>();
        data.put("phrase5", value(approved ? "通过" : "未通过"));
        data.put("thing27", value(shortText(reason == null || reason.isBlank() ? (approved ? "内容符合社区规范" : "内容需修改") : reason, 20)));
        data.put("date7", value(LocalDateTime.now().format(WX_DATE)));
        send(userId, auditTemplate, "pages/community/detail?id=" + post.getId(), data);
    }

    private void send(Long userId, String templateId, String page, Map<String, Object> data) {
        if (templateId == null || templateId.isBlank()) {
            return;
        }
        AppUser user = userMapper.selectById(userId);
        if (user == null || user.getOpenid() == null || user.getOpenid().length() < 20) {
            // 本地演示账号（demo-user）不是真实微信 OpenID，跳过订阅消息，不阻断主流程。
            return;
        }
        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("touser", user.getOpenid());
        payload.put("template_id", templateId);
        payload.put("page", page);
        payload.put("miniprogram_state", "developer");
        payload.put("lang", "zh_CN");
        payload.put("data", data);
        for (int attempt = 0; attempt < 2; attempt++) {
            try {
                String token = accessToken(attempt > 0);
                if (token == null) return;
                String url = "https://api.weixin.qq.com/cgi-bin/message/subscribe/send?access_token=" + token;
                HttpHeaders headers = new HttpHeaders();
                headers.setContentType(MediaType.APPLICATION_JSON);
                ResponseEntity<String> response = restTemplate.postForEntity(url,
                        new HttpEntity<>(objectMapper.writeValueAsString(payload), headers), String.class);
                Map<String, Object> body = response.getBody() == null ? Map.of()
                        : objectMapper.readValue(response.getBody(), new TypeReference<Map<String, Object>>() {});
                int errcode = body.get("errcode") == null ? 0 : Integer.parseInt(String.valueOf(body.get("errcode")));
                if (errcode == 0) {
                    log.info("WeChat subscribe message sent, userId={}, template={}", userId, templateId);
                    return;
                }
                if (errcode == 40001 || errcode == 42001) {
                    accessToken = null;
                    tokenExpireAt = 0L;
                    continue;
                }
                log.warn("WeChat subscribe message failed, errcode={}, errmsg={}", errcode, body.get("errmsg"));
                return;
            } catch (Exception e) {
                log.warn("WeChat subscribe message error: {}", e.getMessage());
                return;
            }
        }
    }

    private synchronized String accessToken(boolean force) {
        if (!force && accessToken != null && System.currentTimeMillis() < tokenExpireAt) {
            return accessToken;
        }
        if (appid == null || appid.isBlank() || secret == null || secret.isBlank()) {
            return null;
        }
        try {
            String url = "https://api.weixin.qq.com/cgi-bin/token?grant_type=client_credential&appid=" + appid + "&secret=" + secret;
            String raw = restTemplate.getForObject(url, String.class);
            Map<String, Object> body = raw == null ? Map.of() : objectMapper.readValue(raw, new TypeReference<Map<String, Object>>() {});
            Object token = body.get("access_token");
            if (token == null) {
                log.warn("WeChat access_token unavailable: {}", body.get("errmsg"));
                return null;
            }
            accessToken = String.valueOf(token);
            tokenExpireAt = System.currentTimeMillis() + 6600_000L;
            return accessToken;
        } catch (Exception e) {
            log.warn("WeChat access_token error: {}", e.getMessage());
            return null;
        }
    }

    private Map<String, Object> value(String value) {
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("value", value == null ? "" : value);
        return map;
    }

    private String shortText(String value, int max) {
        if (value == null) return "";
        return value.length() <= max ? value : value.substring(0, max - 1) + "…";
    }

    private String formatDate(LocalDateTime time) {
        return time == null ? LocalDateTime.now().format(WX_DATE) : time.format(WX_DATE);
    }
}
