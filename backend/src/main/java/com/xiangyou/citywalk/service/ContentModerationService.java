package com.xiangyou.citywalk.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.Base64;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * 腾讯云内容安全（TMS · TextModeration）文本审核接入。
 *
 * 未配置密钥（CONTENT_MODERATION_ENABLED=false 或无 SecretId/SecretKey）时返回 NOT_CONFIGURED，
 * 由 PostService 继续走本地 DFA 敏感词兜底，不影响演示。配置后：Pass 放行，Review/Block 转人工审核。
 */
@Service
public class ContentModerationService {

    private final RestTemplate restTemplate;
    private final ObjectMapper objectMapper;

    @Value("${app.content-moderation.enabled:false}")
    private boolean enabled;

    @Value("${app.content-moderation.provider:tencent}")
    private String provider;

    @Value("${app.content-moderation.tencent.secret-id:}")
    private String secretId;

    @Value("${app.content-moderation.tencent.secret-key:}")
    private String secretKey;

    @Value("${app.content-moderation.tencent.region:ap-guangzhou}")
    private String region;

    @Value("${app.content-moderation.tencent.endpoint:tms.tencentcloudapi.com}")
    private String endpoint;

    public ContentModerationService(RestTemplate restTemplate, ObjectMapper objectMapper) {
        this.restTemplate = restTemplate;
        this.objectMapper = objectMapper;
    }

    public boolean isConfigured() {
        return enabled && secretId != null && !secretId.isBlank() && secretKey != null && !secretKey.isBlank();
    }

    public String providerLabel() {
        if (provider == null || provider.isBlank()) return "tencent";
        return provider;
    }

    /**
     * 返回 status: PASS / REVIEW / BLOCK / NOT_CONFIGURED / ERROR。
     * 调用失败按 ERROR 处理，由调用方转人工审核，绝不阻断用户请求。
     */
    public Map<String, Object> checkText(String text) {
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("provider", providerLabel());
        result.put("configured", isConfigured());
        if (text == null || text.isBlank()) {
            result.put("status", "PASS");
            return result;
        }
        if (!isConfigured()) {
            result.put("status", "NOT_CONFIGURED");
            return result;
        }
        if (!"tencent".equalsIgnoreCase(providerLabel())) {
            result.put("status", "ERROR");
            result.put("message", "暂不支持的内容审核服务商: " + providerLabel());
            return result;
        }
        try {
            String response = callTencentTextModeration(text);
            JsonNode responseNode = objectMapper.readTree(response).path("Response");
            if (responseNode.has("Error")) {
                result.put("status", "ERROR");
                result.put("message", responseNode.path("Error").path("Message").asText("腾讯云内容审核调用失败"));
                return result;
            }
            String verdict = responseNode.path("Result").asText("Pass");
            String label = responseNode.path("Label").asText("");
            double score = responseNode.path("Score").asDouble(0);
            if ("Block".equalsIgnoreCase(verdict)) {
                result.put("status", "BLOCK");
            } else if ("Review".equalsIgnoreCase(verdict)) {
                result.put("status", "REVIEW");
            } else {
                result.put("status", "PASS");
            }
            result.put("label", label);
            result.put("score", score);
            result.put("requestId", responseNode.path("RequestId").asText(""));
            return result;
        } catch (Exception e) {
            result.put("status", "ERROR");
            result.put("message", e.getMessage() == null ? "腾讯云内容审核调用失败" : e.getMessage());
            return result;
        }
    }

    private String callTencentTextModeration(String text) throws Exception {
        long timestamp = Instant.now().getEpochSecond();
        String date = Instant.ofEpochSecond(timestamp).atZone(ZoneOffset.UTC).toLocalDate().toString();
        String host = endpoint == null || endpoint.isBlank() ? "tms.tencentcloudapi.com" : endpoint;
        String contentType = "application/json; charset=utf-8";
        String payload = objectMapper.writeValueAsString(Map.of(
                "Content", Base64.getEncoder().encodeToString(text.getBytes(StandardCharsets.UTF_8))));
        String canonicalHeaders = "content-type:" + contentType + "\nhost:" + host + "\n";
        String signedHeaders = "content-type;host";
        String canonicalRequest = "POST\n/\n\n" + canonicalHeaders + "\n" + signedHeaders + "\n" + sha256Hex(payload);
        String stringToSign = "TC3-HMAC-SHA256\n" + timestamp + "\n" + date + "/tms/tc3_request\n"
                + sha256Hex(canonicalRequest);
        byte[] secretDate = hmacSha256(("TC3" + secretKey).getBytes(StandardCharsets.UTF_8), date);
        byte[] secretService = hmacSha256(secretDate, "tms");
        byte[] secretSigning = hmacSha256(secretService, "tc3_request");
        String signature = toHex(hmacSha256(secretSigning, stringToSign));
        String authorization = "TC3-HMAC-SHA256 Credential=" + secretId + "/" + date + "/tms/tc3_request, SignedHeaders="
                + signedHeaders + ", Signature=" + signature;

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.parseMediaType(contentType));
        headers.set("Host", host);
        headers.set("X-TC-Action", "TextModeration");
        headers.set("X-TC-Version", "2020-12-29");
        headers.set("X-TC-Timestamp", String.valueOf(timestamp));
        if (region != null && !region.isBlank()) headers.set("X-TC-Region", region);
        headers.set("Authorization", authorization);

        ResponseEntity<String> resp = restTemplate.exchange("https://" + host, HttpMethod.POST,
                new HttpEntity<>(payload, headers), String.class);
        return resp.getBody() == null ? "{}" : resp.getBody();
    }

    private static byte[] hmacSha256(byte[] key, String message) throws Exception {
        Mac mac = Mac.getInstance("HmacSHA256");
        mac.init(new SecretKeySpec(key, "HmacSHA256"));
        return mac.doFinal(message.getBytes(StandardCharsets.UTF_8));
    }

    private static String sha256Hex(String value) throws Exception {
        MessageDigest digest = MessageDigest.getInstance("SHA-256");
        return toHex(digest.digest(value.getBytes(StandardCharsets.UTF_8)));
    }

    private static String toHex(byte[] value) {
        StringBuilder out = new StringBuilder();
        for (byte b : value) out.append(String.format("%02x", b));
        return out.toString();
    }
}
