package com.xiangyou.citywalk.service;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.xiangyou.citywalk.common.BizException;
import com.xiangyou.citywalk.entity.AppUser;
import com.xiangyou.citywalk.entity.UserInterest;
import com.xiangyou.citywalk.mapper.AppUserMapper;
import com.xiangyou.citywalk.mapper.UserInterestMapper;
import com.xiangyou.citywalk.security.JwtUtil;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.client.RestTemplate;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class AuthService {

    private final AppUserMapper userMapper;
    private final UserInterestMapper interestMapper;
    private final JwtUtil jwtUtil;
    private final PasswordEncoder passwordEncoder;
    private final RestTemplate restTemplate;
    private final NotificationService notificationService;
    private final ObjectMapper objectMapper;

    @Value("${app.wechat.appid:}")
    private String appid;

    @Value("${app.wechat.secret:}")
    private String secret;

    @Transactional
    public Map<String, Object> wechatLogin(String code, String nickname, String avatar, String ip) {
        if (code == null || code.isBlank()) {
            throw new BizException("缺少微信登录 code");
        }
        String openid;
        if (secret == null || secret.isBlank()) {
            // 未配置 AppSecret 时固定映射到 demo-user，避免每次 wx.login 的 code 变化导致重复建号。
            openid = "demo-user";
        } else {
            openid = requestOpenid(code);
        }
        AppUser user = userMapper.selectOne(new LambdaQueryWrapper<AppUser>().eq(AppUser::getOpenid, openid));
        if (user == null) {
            user = new AppUser();
            user.setOpenid(openid);
            user.setNickname(nickname == null || nickname.isBlank() ? "巷游新朋友" : nickname);
            user.setAvatar(avatar == null || avatar.isBlank() ? "/assets/avatar-default.png" : avatar);
            user.setRole("USER");
            user.setCreditScore(100);
            user.setCreditFrozen(0);
            user.setVipLevel(0);
            user.setStatus("ACTIVE");
            user.setCreatedAt(LocalDateTime.now());
            user.setUpdatedAt(LocalDateTime.now());
            userMapper.insert(user);
        }
        return loginResult(user, ip);
    }

    private String requestOpenid(String code) {
        String url = "https://api.weixin.qq.com/sns/jscode2session?appid=" + appid
                + "&secret=" + secret + "&js_code=" + code + "&grant_type=authorization_code";
        try {
            // 微信 jscode2session 常见返回 text/plain，先取字符串再按 JSON 解析。
            String raw = restTemplate.getForObject(url, String.class);
            Map<String, Object> response = raw == null ? null
                    : objectMapper.readValue(raw, new TypeReference<Map<String, Object>>() {});
            Object openid = response == null ? null : response.get("openid");
            if (openid == null) {
                throw new BizException("微信登录失败：" + (response == null ? "空响应" : response.get("errmsg")));
            }
            return String.valueOf(openid);
        } catch (BizException e) {
            throw e;
        } catch (Exception e) {
            log.warn("WeChat jscode2session request failed: {}", e.getMessage());
            throw new BizException("微信服务连接失败，请检查 AppID/AppSecret");
        }
    }

    @Transactional
    public Map<String, Object> devLogin(String role, String nickname, String ip) {
        String normalized = role == null ? "USER" : role.toUpperCase();
        AppUser user;
        if ("ADMIN".equals(normalized)) {
            user = userMapper.selectOne(new LambdaQueryWrapper<AppUser>().eq(AppUser::getUsername, "admin"));
            if (user == null) {
                throw new BizException("演示管理员未初始化");
            }
        } else {
            String openid = "LEADER".equals(normalized) ? "demo-leader" : "demo-user";
            user = userMapper.selectOne(new LambdaQueryWrapper<AppUser>().eq(AppUser::getOpenid, openid));
            if (user == null) {
                user = createDemoUser(openid, nickname, "LEADER".equals(normalized) ? "LEADER" : "USER");
            }
        }
        return loginResult(user, ip);
    }

    public Map<String, Object> adminLogin(String username, String password, String ip) {
        AppUser user = userMapper.selectOne(new LambdaQueryWrapper<AppUser>().eq(AppUser::getUsername, username));
        if (user == null || user.getPassword() == null || !passwordEncoder.matches(password, user.getPassword())) {
            throw new BizException(401, "账号或密码错误");
        }
        if (!List.of("ADMIN", "OPERATOR", "AUDITOR", "MERCHANT").contains(user.getRole())) {
            throw new BizException(403, "该账号无后台权限");
        }
        if (!"ACTIVE".equals(user.getStatus())) {
            throw new BizException(403, "账号已被禁用");
        }
        return loginResult(user, ip);
    }

    private AppUser createDemoUser(String openid, String nickname, String role) {
        AppUser user = new AppUser();
        user.setOpenid(openid);
        user.setNickname(nickname == null || nickname.isBlank() ? ("LEADER".equals(role) ? "周屿" : "林小满") : nickname);
        user.setAvatar("/assets/avatar-" + ("LEADER".equals(role) ? "2" : "1") + ".png");
        user.setRole(role);
        user.setCreditScore(100);
        user.setCreditFrozen(0);
        user.setVipLevel(0);
        user.setStatus("ACTIVE");
        user.setCity("杭州");
        user.setCreatedAt(LocalDateTime.now());
        user.setUpdatedAt(LocalDateTime.now());
        userMapper.insert(user);
        for (String tag : List.of("历史建筑", "探店美食", "摄影")) {
            UserInterest interest = new UserInterest();
            interest.setUserId(user.getId());
            interest.setTag(tag);
            interest.setCreatedAt(LocalDateTime.now());
            interestMapper.insert(interest);
        }
        return user;
    }

    private Map<String, Object> loginResult(AppUser user, String ip) {
        if (!"ACTIVE".equals(user.getStatus())) {
            throw new BizException(403, "账号已被禁用");
        }
        String previousIp = user.getLastLoginIp();
        if (ip != null && !ip.isBlank() && previousIp != null && !previousIp.isBlank() && !previousIp.equals(ip)) {
            notificationService.send(user.getId(), "SECURITY", "异地登录提醒",
                    "检测到你的账号在新网络环境登录，如非本人操作请及时修改登录凭证并联系平台。");
        }
        user.setLastLoginAt(LocalDateTime.now());
        user.setLastLoginIp(ip);
        userMapper.updateById(user);
        Map<String, Object> result = new HashMap<>();
        result.put("token", jwtUtil.generate(user));
        result.put("expiresIn", jwtUtil.getExpirationMs() / 1000);
        result.put("user", basicView(user));
        result.put("needOnboarding", interestMapper.selectCount(new LambdaQueryWrapper<UserInterest>()
                .eq(UserInterest::getUserId, user.getId())) == 0);
        return result;
    }

    public Map<String, Object> basicView(AppUser user) {
        Map<String, Object> map = new HashMap<>();
        map.put("id", user.getId());
        map.put("nickname", user.getNickname());
        map.put("avatar", user.getAvatar());
        map.put("phone", user.getPhone());
        map.put("verified", user.getVerified());
        map.put("realNameStatus", Boolean.TRUE.equals(user.getVerified()) ? "VERIFIED" : "UNVERIFIED");
        map.put("role", user.getRole());
        map.put("username", user.getUsername());
        map.put("merchantId", user.getMerchantId());
        map.put("creditScore", user.getCreditScore());
        map.put("creditFrozen", user.getCreditFrozen());
        map.put("vipLevel", user.getVipLevel());
        map.put("vipExpireAt", user.getVipExpireAt());
        map.put("city", user.getCity());
        map.put("bio", user.getBio());
        map.put("status", user.getStatus());
        map.put("interests", interestMapper.selectList(new LambdaQueryWrapper<UserInterest>()
                        .eq(UserInterest::getUserId, user.getId()))
                .stream().map(UserInterest::getTag).collect(Collectors.toList()));
        return map;
    }

    public void logout(String token) {
        // JWT 无状态，客户端删除即可；此处作为审计/前端语义入口。
        log.info("user logout token={}", token == null ? "-" : token.substring(0, Math.min(12, token.length())));
    }
}
