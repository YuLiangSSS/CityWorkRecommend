package com.xiangyou.citywalk.service;

import com.aliyun.oss.OSS;
import com.aliyun.oss.OSSClientBuilder;
import com.aliyun.oss.model.ObjectMetadata;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.InputStream;
import java.net.URL;
import java.time.LocalDate;
import java.util.Date;
import java.util.UUID;

/**
 * 阿里云 OSS 存储适配。配置完整时启用，否则由 UploadController 回退到本地存储。
 */
@Slf4j
@Service
public class OssStorageService {

    @Value("${app.oss.endpoint:}")
    private String endpoint;

    @Value("${app.oss.access-key-id:}")
    private String accessKeyId;

    @Value("${app.oss.access-key-secret:}")
    private String accessKeySecret;

    @Value("${app.oss.bucket:}")
    private String bucket;

    public boolean isConfigured() {
        return notBlank(endpoint) && notBlank(accessKeyId) && notBlank(accessKeySecret) && notBlank(bucket);
    }

    /**
     * @return 公网访问 URL；未配置或上传失败返回 null。
     */
    public String upload(MultipartFile file, String extension) {
        if (!isConfigured()) {
            return null;
        }
        String normalizedEndpoint = endpoint.replaceFirst("^https?://", "").replaceAll("/+$", "");
        String objectKey = "citywalk/" + LocalDate.now() + "/" + UUID.randomUUID().toString().replace("-", "") + "." + extension;
        OSS client = new OSSClientBuilder().build(normalizedEndpoint, accessKeyId, accessKeySecret);
        try (InputStream input = file.getInputStream()) {
            ObjectMetadata metadata = new ObjectMetadata();
            metadata.setContentLength(file.getSize());
            if (file.getContentType() != null) {
                metadata.setContentType(file.getContentType());
            }
            // 对象继承 Bucket 的读权限；部分账号禁止单独设置 object ACL。
            client.putObject(bucket, objectKey, input, metadata);
            // Bucket 默认私有，返回 30 天有效的签名地址，保证前端可以直接展示。
            URL signedUrl = client.generatePresignedUrl(bucket, objectKey,
                    new Date(System.currentTimeMillis() + 30L * 24 * 60 * 60 * 1000));
            log.info("OSS upload success: {}", objectKey);
            return signedUrl.toString().replaceFirst("^http://", "https://");
        } catch (Exception e) {
            log.warn("OSS upload failed, fallback to local storage: {}", e.getMessage());
            return null;
        } finally {
            client.shutdown();
        }
    }

    private boolean notBlank(String value) {
        return value != null && !value.isBlank();
    }
}
