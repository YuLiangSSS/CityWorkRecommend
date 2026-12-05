package com.xiangyou.citywalk.service;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.xiangyou.citywalk.common.BizException;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.RestTemplate;

import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * 短信验证码服务。
 * 配置 app.sms.spug-url 后走 Spug 短信验证码接口（POST /sms/<TEMPLATE_CODE>）。
 * 未配置时保留 123456 本地演示验证码。
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class SmsService {

    private final RestTemplate restTemplate;
    private final ObjectMapper objectMapper;

    @Value("${app.sms.spug-url:}")
    private String spugUrl;

    @Value("${app.sms.mock-code:123456}")
    private String mockCode;

    @Value("${app.demo-mode:true}")
    private boolean demoMode;

    private final Map<String, CodeEntry> codeCache = new ConcurrentHashMap<>();
    private final SecureRandom random = new SecureRandom();

    public void sendCode(String phone) {
        if (phone == null || !phone.matches("^1[3-9]\\d{9}$")) {
            throw new BizException("请输入正确的手机号");
        }
        String code = String.format("%06d", random.nextInt(1_000_000));
        if (spugUrl != null && !spugUrl.isBlank()) {
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_FORM_URLENCODED);
            MultiValueMap<String, String> body = new LinkedMultiValueMap<>();
            body.add("to", phone);
            body.add("code", code);
            try {
                ResponseEntity<String> response = restTemplate.postForEntity(spugUrl, new HttpEntity<>(body, headers), String.class);
                Map<String, Object> result = response.getBody() == null ? Map.of()
                        : objectMapper.readValue(response.getBody(), new TypeReference<Map<String, Object>>() {});
                if (!response.getStatusCode().is2xxSuccessful()
                        || (result.get("code") != null && !"200".equals(String.valueOf(result.get("code"))))) {
                    Object msg = result.get("msg") != null ? result.get("msg") : result.get("message");
                    throw new BizException("短信发送失败：" + (msg == null ? "通道返回异常" : msg));
                }
                log.info("Spug SMS accepted, phone={}", maskPhone(phone));
            } catch (BizException e) {
                throw e;
            } catch (Exception e) {
                log.warn("Spug SMS failed: {}", e.getMessage());
                throw new BizException("短信发送失败，请检查 Spug 通道配置");
            }
        } else if (!demoMode) {
            throw new BizException("短信服务尚未配置");
        } else {
            code = mockCode;
            log.info("SMS demo mode, phone={}, code={}", maskPhone(phone), code);
        }
        codeCache.put(phone, new CodeEntry(code, LocalDateTime.now().plusMinutes(5)));
    }

    public void verify(String phone, String code) {
        if (phone == null || code == null || code.isBlank()) {
            throw new BizException("请输入验证码");
        }
        CodeEntry entry = codeCache.get(phone);
        if (entry != null && entry.expireAt.isAfter(LocalDateTime.now()) && entry.code.equals(code)) {
            codeCache.remove(phone);
            return;
        }
        if (demoMode && mockCode.equals(code)) {
            return;
        }
        throw new BizException("验证码错误或已过期");
    }

    private String maskPhone(String phone) {
        return phone.length() == 11 ? phone.substring(0, 3) + "****" + phone.substring(7) : phone;
    }

    private static class CodeEntry {
        private final String code;
        private final LocalDateTime expireAt;

        private CodeEntry(String code, LocalDateTime expireAt) {
            this.code = code;
            this.expireAt = expireAt;
        }
    }
}
