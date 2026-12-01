package com.xiangyou.citywalk.controller;

import com.xiangyou.citywalk.common.ApiResponse;
import com.xiangyou.citywalk.security.LoginUser;
import com.xiangyou.citywalk.service.AuthService;
import com.xiangyou.citywalk.service.UserService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import javax.servlet.http.HttpServletRequest;
import java.util.Map;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {

    private final AuthService authService;
    private final UserService userService;

    @PostMapping("/wechat-login")
    public ApiResponse<Map<String, Object>> wechatLogin(@RequestBody Map<String, Object> body,
                                                        HttpServletRequest request) {
        return ApiResponse.ok(authService.wechatLogin(
                str(body.get("code")), str(body.get("nickname")), str(body.get("avatar")), clientIp(request)));
    }

    @PostMapping("/dev-login")
    public ApiResponse<Map<String, Object>> devLogin(@RequestBody(required = false) Map<String, Object> body,
                                                     HttpServletRequest request) {
        Map<String, Object> safe = body == null ? Map.of() : body;
        return ApiResponse.ok(authService.devLogin(str(safe.get("role")), str(safe.get("nickname")), clientIp(request)));
    }

    @PostMapping("/admin-login")
    public ApiResponse<Map<String, Object>> adminLogin(@RequestBody Map<String, Object> body,
                                                       HttpServletRequest request) {
        return ApiResponse.ok(authService.adminLogin(str(body.get("username")), str(body.get("password")), clientIp(request)));
    }

    @GetMapping("/me")
    public ApiResponse<Map<String, Object>> me(@AuthenticationPrincipal LoginUser user) {
        return ApiResponse.ok(userService.me(user.getId()));
    }

    @PostMapping("/logout")
    public ApiResponse<Void> logout(@RequestHeader(value = "Authorization", required = false) String authorization) {
        authService.logout(authorization == null ? null : authorization.replace("Bearer ", ""));
        return ApiResponse.ok();
    }

    private String str(Object value) {
        return value == null ? null : String.valueOf(value);
    }

    private String clientIp(HttpServletRequest request) {
        String forwarded = request.getHeader("X-Forwarded-For");
        if (forwarded != null && !forwarded.isBlank()) {
            return forwarded.split(",")[0].trim();
        }
        return request.getRemoteAddr();
    }
}
