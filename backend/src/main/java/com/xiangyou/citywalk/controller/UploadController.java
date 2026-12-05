package com.xiangyou.citywalk.controller;

import com.xiangyou.citywalk.common.ApiResponse;
import com.xiangyou.citywalk.common.BizException;
import com.xiangyou.citywalk.security.LoginUser;
import com.xiangyou.citywalk.service.OssStorageService;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.io.File;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.time.LocalDate;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

@RestController
@RequestMapping("/api/upload")
@RequiredArgsConstructor
public class UploadController {

    private final OssStorageService ossStorageService;

    @Value("${app.upload-dir:./uploads}")
    private String uploadDir;

    private static final Set<String> ALLOWED = Set.of("jpg", "jpeg", "png", "webp", "gif");

    @PostMapping
    public ApiResponse<Map<String, String>> upload(@AuthenticationPrincipal LoginUser user,
                                                   @RequestParam("file") MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new BizException("请选择要上传的图片");
        }
        String original = file.getOriginalFilename() == null ? "image.jpg" : file.getOriginalFilename();
        String ext = original.contains(".") ? original.substring(original.lastIndexOf('.') + 1).toLowerCase() : "jpg";
        if (!ALLOWED.contains(ext)) {
            throw new BizException("仅支持 jpg/png/webp/gif 图片");
        }
        String ossUrl = ossStorageService.upload(file, ext);
        if (ossUrl != null) {
            String secureUrl = ossUrl.startsWith("http://") ? "https://" + ossUrl.substring(7) : ossUrl;
            return ApiResponse.ok(Map.of("url", secureUrl, "name", original, "storage", "OSS"));
        }
        try {
            String date = LocalDate.now().toString();
            Path dir = Paths.get(uploadDir, date).toAbsolutePath().normalize();
            Files.createDirectories(dir);
            String name = UUID.randomUUID().toString().replace("-", "") + "." + ext;
            File target = dir.resolve(name).toFile();
            file.transferTo(target);
            return ApiResponse.ok(Map.of("url", "/uploads/" + date + "/" + name, "name", name, "storage", "LOCAL"));
        } catch (Exception e) {
            throw new BizException("图片上传失败");
        }
    }
}
