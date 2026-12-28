package com.xiangyou.citywalk.controller;

import com.xiangyou.citywalk.common.ApiResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/meta")
public class MetaController {

    @Value("${app.demo-mode:true}")
    private boolean demoMode;

    @Value("${app.tencent.map-key:}")
    private String tencentMapKey;

    @Value("${app.wechat.secret:}")
    private String wechatSecret;

    @Value("${app.sms.spug-url:}")
    private String spugSmsUrl;

    @Value("${app.oss.access-key-id:}")
    private String ossAccessKeyId;

    @Value("${app.wechat.subscribe.team-approve-template:}")
    private String teamApproveTemplate;

    @Value("${app.wechat.subscribe.trip-remind-template:}")
    private String tripRemindTemplate;

    @Value("${app.wechat.subscribe.audit-template:}")
    private String auditTemplate;

    @Value("${app.content-moderation.provider:tencent_ci}")
    private String contentModerationProvider;

    @Value("${app.content-moderation.enabled:false}")
    private boolean contentModerationEnabled;

    @Value("${app.content-moderation.tencent.secret-id:}")
    private String contentModerationSecretId;

    @Value("${app.content-moderation.tencent.secret-key:}")
    private String contentModerationSecretKey;

    @Value("${app.content-moderation.tencent.bucket:}")
    private String contentModerationBucket;

    @GetMapping("/interests")
    public ApiResponse<List<Map<String, Object>>> interests() {
        return ApiResponse.ok(List.of(
                tag("历史建筑", "🏛", "在旧居与街巷里读城市"),
                tag("探店美食", "🥢", "边走边吃才是正经事"),
                tag("摄影", "📷", "追一场好光线"),
                tag("市井烟火", "🏮", "钻进菜场和弄堂"),
                tag("建筑美学", "📐", "看房子，也看城市"),
                tag("咖啡", "☕", "走累了就坐一会"),
                tag("艺术", "🎨", "展览、书店与工作室"),
                tag("自然徒步", "🌿", "把周末交给山野"),
                tag("茶文化", "🍵", "一盏茶里的慢时间"),
                tag("夜景", "🌙", "灯亮以后再看一遍"),
                tag("湖景", "🌊", "沿着水边走"),
                tag("工业风", "🏭", "仓库与码头的记忆")
        ));
    }

    @GetMapping("/app")
    public ApiResponse<Map<String, Object>> appInfo() {
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("name", "巷游 CityWalk");
        map.put("slogan", "于城市街巷间与同好相遇");
        map.put("demoMode", demoMode);
        map.put("wechatConfigured", wechatSecret != null && !wechatSecret.isBlank());
        map.put("mapConfigured", tencentMapKey != null && !tencentMapKey.isBlank());
        map.put("mapKey", tencentMapKey);
        map.put("smsConfigured", spugSmsUrl != null && !spugSmsUrl.isBlank());
        map.put("smsProvider", "spug");
        map.put("ossConfigured", ossAccessKeyId != null && !ossAccessKeyId.isBlank());
        map.put("subscribeConfigured", teamApproveTemplate != null && !teamApproveTemplate.isBlank());
        map.put("subscribeTemplates", Map.of(
                "teamApprove", teamApproveTemplate == null ? "" : teamApproveTemplate,
                "tripRemind", tripRemindTemplate == null ? "" : tripRemindTemplate,
                "audit", auditTemplate == null ? "" : auditTemplate));
        map.put("payMode", "MOCK");
        map.put("contentModerationProvider", contentModerationProvider);
        map.put("contentModerationConfigured", contentModerationEnabled
                && contentModerationSecretId != null && !contentModerationSecretId.isBlank()
                && contentModerationSecretKey != null && !contentModerationSecretKey.isBlank()
                && contentModerationBucket != null && !contentModerationBucket.isBlank());
        map.put("contentModerationCapabilities", List.of("text", "image"));
        map.put("apiVersion", "1.0.0");
        return ApiResponse.ok(map);
    }

    private Map<String, Object> tag(String name, String icon, String desc) {
        return Map.of("name", name, "icon", icon, "description", desc);
    }
}
