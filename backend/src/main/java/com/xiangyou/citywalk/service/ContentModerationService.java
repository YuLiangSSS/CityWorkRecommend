package com.xiangyou.citywalk.service;

import com.qcloud.cos.COSClient;
import com.qcloud.cos.ClientConfig;
import com.qcloud.cos.auth.BasicCOSCredentials;
import com.qcloud.cos.http.HttpProtocol;
import com.qcloud.cos.model.ciModel.auditing.AuditingInputObject;
import com.qcloud.cos.model.ciModel.auditing.AuditingJobsDetail;
import com.qcloud.cos.model.ciModel.auditing.BatchImageAuditingInputObject;
import com.qcloud.cos.model.ciModel.auditing.BatchImageAuditingRequest;
import com.qcloud.cos.model.ciModel.auditing.BatchImageAuditingResponse;
import com.qcloud.cos.model.ciModel.auditing.BatchImageJobDetail;
import com.qcloud.cos.model.ciModel.auditing.Conf;
import com.qcloud.cos.model.ciModel.auditing.TextAuditingRequest;
import com.qcloud.cos.model.ciModel.auditing.TextAuditingResponse;
import com.qcloud.cos.region.Region;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.ArrayList;
import java.util.Base64;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

/**
 * 腾讯云数据万象（Cloud Infinite，CI）内容审核接入。
 *
 * 数据万象的审核能力是按类型分开的 API：
 *  - 文本内容同步审核：POST /text/auditing（SDK: createAuditingTextJobs，Content 传 Base64）
 *  - 图片批量审核（同步）：POST /image/auditing（SDK: batchImageAuditing，Url / Content）
 *
 * 需要先开通数据万象并绑定 COS 存储桶，并提供一个有 QcloudCIFullAccess 权限的子账号 SecretId/SecretKey。
 * 未配置密钥/桶（CONTENT_MODERATION_ENABLED=false 或 env 缺项）时返回 NOT_CONFIGURED，由 PostService
 * 继续走本地 DFA 敏感词兜底，不影响演示。配置后：Result=0 放行；1 判定违规 -> BLOCK；2 疑似 -> REVIEW。
 */
@Service
public class ContentModerationService {

    @Value("${app.content-moderation.enabled:false}")
    private boolean enabled;

    @Value("${app.content-moderation.provider:tencent_ci}")
    private String provider;

    @Value("${app.content-moderation.tencent.secret-id:}")
    private String secretId;

    @Value("${app.content-moderation.tencent.secret-key:}")
    private String secretKey;

    @Value("${app.content-moderation.tencent.region:ap-guangzhou}")
    private String region;

    @Value("${app.content-moderation.tencent.bucket:}")
    private String bucket;

    @Value("${app.content-moderation.tencent.biz-type:}")
    private String bizType;

    @Value("${app.upload-dir:./uploads}")
    private String uploadDir;

    @Value("${app.public-base-url:http://127.0.0.1:8080}")
    private String publicBaseUrl;

    public boolean isConfigured() {
        return enabled && notBlank(secretId) && notBlank(secretKey) && notBlank(bucket);
    }

    public String providerLabel() {
        if (provider == null || provider.isBlank()) return "tencent_ci";
        return provider;
    }

    private COSClient buildClient() {
        BasicCOSCredentials credentials = new BasicCOSCredentials(secretId, secretKey);
        ClientConfig config = new ClientConfig(new Region(region));
        config.setHttpProtocol(HttpProtocol.https);
        config.setConnectionTimeout(5000);
        config.setSocketTimeout(15000);
        return new COSClient(credentials, config);
    }

    /**
     * 文本内容同步审核（数据万象 TextAudit，POST /text/auditing）。
     * 返回 status: PASS / REVIEW / BLOCK / NOT_CONFIGURED / ERROR。
     */
    public Map<String, Object> checkText(String text) {
        Map<String, Object> result = baseResult();
        if (text == null || text.isBlank()) {
            result.put("status", "PASS");
            return result;
        }
        if (!isConfigured()) {
            result.put("status", "NOT_CONFIGURED");
            return result;
        }
        COSClient client = null;
        try {
            client = buildClient();
            TextAuditingRequest request = new TextAuditingRequest();
            request.setBucketName(bucket);
            AuditingInputObject input = new AuditingInputObject();
            input.setContent(Base64.getEncoder().encodeToString(text.getBytes(java.nio.charset.StandardCharsets.UTF_8)));
            input.setDataId("text-" + UUID.randomUUID().toString().replace("-", "").substring(0, 16));
            request.setInput(input);
            if (notBlank(bizType)) {
                Conf conf = new Conf();
                conf.setBizType(bizType);
                request.setConf(conf);
            }
            TextAuditingResponse response = client.createAuditingTextJobs(request);
            AuditingJobsDetail detail = response == null ? null : response.getJobsDetail();
            if (detail == null) {
                result.put("status", "ERROR");
                result.put("message", "数据万象文本审核无返回");
                return result;
            }
            if (detail.getState() != null && !"Success".equalsIgnoreCase(detail.getState())) {
                result.put("status", "ERROR");
                result.put("message", detail.getMessage() == null ? "数据万象文本审核失败：" + detail.getState() : detail.getMessage());
                return result;
            }
            String verdict = verdict(detail.getResult());
            result.put("status", verdict);
            result.put("label", detail.getLabel() == null ? "" : detail.getLabel());
            result.put("subLabel", detail.getSubLabel() == null ? "" : detail.getSubLabel());
            result.put("score", maxScore(detail));
            result.put("requestId", response.getRequestId() == null ? "" : response.getRequestId());
            result.put("api", "ci.text.auditing");
            return result;
        } catch (Exception e) {
            result.put("status", "ERROR");
            result.put("message", e.getMessage() == null ? "数据万象文本审核调用失败" : e.getMessage());
            return result;
        } finally {
            if (client != null) client.shutdown();
        }
    }

    /**
     * 图片批量审核（数据万象 ImageAudit，POST /image/auditing，同步）。
     * 支持 http(s) URL；本地 /uploads 文件自动读盘转 Base64 的 Content 提交。
     * 返回 status: PASS / REVIEW / BLOCK / NOT_CONFIGURED / ERROR + items 明细。
     */
    public Map<String, Object> checkImages(List<String> images) {
        Map<String, Object> result = baseResult();
        List<Map<String, Object>> items = new ArrayList<>();
        result.put("items", items);
        if (images == null || images.isEmpty()) {
            result.put("status", "PASS");
            return result;
        }
        if (!isConfigured()) {
            result.put("status", "NOT_CONFIGURED");
            return result;
        }
        COSClient client = null;
        try {
            client = buildClient();
            List<BatchImageAuditingInputObject> inputs = new ArrayList<>();
            for (int i = 0; i < images.size(); i++) {
                String src = images.get(i);
                if (src == null || src.isBlank()) continue;
                BatchImageAuditingInputObject input = new BatchImageAuditingInputObject();
                input.setDataId("img-" + i);
                String localBase64 = localImageBase64(src);
                if (localBase64 != null) {
                    input.setContent(localBase64);
                } else {
                    input.setUrl(absoluteUrl(src));
                }
                inputs.add(input);
            }
            if (inputs.isEmpty()) {
                result.put("status", "PASS");
                return result;
            }
            BatchImageAuditingRequest request = new BatchImageAuditingRequest();
            request.setBucketName(bucket);
            request.setInputList(inputs);
            if (notBlank(bizType)) {
                Conf conf = new Conf();
                conf.setBizType(bizType);
                request.setConf(conf);
            }
            BatchImageAuditingResponse response = client.batchImageAuditing(request);
            List<BatchImageJobDetail> details = response == null ? null : response.getJobList();
            if (details == null || details.isEmpty()) {
                result.put("status", "ERROR");
                result.put("message", "数据万象图片审核无返回");
                return result;
            }
            boolean block = false, review = false, error = false;
            for (BatchImageJobDetail d : details) {
                String st = verdict(d.getResult());
                if ("BLOCK".equals(st)) block = true;
                else if ("REVIEW".equals(st)) review = true;
                else if ("ERROR".equals(st)) error = true;
                Map<String, Object> item = new LinkedHashMap<>();
                item.put("dataId", d.getDataId());
                item.put("status", st);
                item.put("label", d.getLabel() == null ? "" : d.getLabel());
                item.put("subLabel", d.getSubLabel() == null ? "" : d.getSubLabel());
                item.put("score", parseScore(d.getScore()));
                items.add(item);
            }
            result.put("status", block ? "BLOCK" : review ? "REVIEW" : error ? "ERROR" : "PASS");
            result.put("requestId", response.getRequestId() == null ? "" : response.getRequestId());
            result.put("api", "ci.image.auditing");
            return result;
        } catch (Exception e) {
            result.put("status", "ERROR");
            result.put("message", e.getMessage() == null ? "数据万象图片审核调用失败" : e.getMessage());
            return result;
        } finally {
            if (client != null) client.shutdown();
        }
    }

    private Map<String, Object> baseResult() {
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("provider", providerLabel());
        result.put("configured", isConfigured());
        return result;
    }

    private String verdict(String result) {
        if (result == null || result.isBlank()) return "ERROR";
        switch (result.trim()) {
            case "0": return "PASS";
            case "1": return "BLOCK";
            case "2": return "REVIEW";
            default: return "ERROR";
        }
    }

    private double maxScore(AuditingJobsDetail d) {
        double max = 0;
        for (Object info : new Object[]{d.getPornInfo(), d.getTerroristInfo(), d.getPoliticsInfo(), d.getAdsInfo(), d.getAbuseInfo(), d.getIllegalInfo()}) {
            if (info == null) continue;
            try {
                java.lang.reflect.Method m = info.getClass().getMethod("getScore");
                Object v = m.invoke(info);
                max = Math.max(max, parseScore(v == null ? null : String.valueOf(v)));
            } catch (Exception ignored) { }
        }
        return max;
    }

    private double parseScore(String value) {
        try { return Double.parseDouble(value == null ? "0" : value); } catch (Exception e) { return 0; }
    }

    private String localImageBase64(String src) {
        try {
            if (src.startsWith("data:image/")) {
                int comma = src.indexOf(',');
                if (comma > 0) return src.substring(comma + 1);
            }
            String rel = null;
            if (src.startsWith("/uploads/")) rel = src.substring("/uploads/".length());
            else if (src.startsWith("uploads/")) rel = src.substring("uploads/".length());
            if (rel == null) return null;
            Path file = Paths.get(uploadDir, rel).toAbsolutePath().normalize();
            if (!Files.isRegularFile(file)) return null;
            byte[] bytes = Files.readAllBytes(file);
            return Base64.getEncoder().encodeToString(bytes);
        } catch (Exception e) {
            return null;
        }
    }

    private String absoluteUrl(String src) {
        if (src.startsWith("http://") || src.startsWith("https://")) return src;
        String base = publicBaseUrl == null ? "" : publicBaseUrl.replaceAll("/+$", "");
        return base + (src.startsWith("/") ? src : "/" + src);
    }

    private boolean notBlank(String value) {
        return value != null && !value.isBlank();
    }
}
