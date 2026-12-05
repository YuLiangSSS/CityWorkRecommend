package com.xiangyou.citywalk.controller;

import com.xiangyou.citywalk.common.ApiResponse;
import com.xiangyou.citywalk.common.PageResult;
import com.xiangyou.citywalk.entity.CreditLog;
import com.xiangyou.citywalk.security.LoginUser;
import com.xiangyou.citywalk.service.CreditService;
import com.xiangyou.citywalk.service.SmsService;
import com.xiangyou.citywalk.service.UserService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/users")
@RequiredArgsConstructor
public class UserController {

    private final UserService userService;
    private final CreditService creditService;
    private final SmsService smsService;

    @GetMapping("/me")
    public ApiResponse<Map<String, Object>> me(@AuthenticationPrincipal LoginUser user) {
        return ApiResponse.ok(userService.me(user.getId()));
    }

    @PutMapping("/me")
    public ApiResponse<Map<String, Object>> update(@AuthenticationPrincipal LoginUser user,
                                                   @RequestBody Map<String, Object> body) {
        return ApiResponse.ok(userService.update(user.getId(), body));
    }

    @PutMapping("/me/interests")
    @SuppressWarnings("unchecked")
    public ApiResponse<List<String>> saveInterests(@AuthenticationPrincipal LoginUser user,
                                                   @RequestBody Map<String, Object> body) {
        Object tags = body.get("tags");
        return ApiResponse.ok(userService.saveInterests(user.getId(),
                tags instanceof List ? (List<String>) tags : List.of()));
    }

    @GetMapping("/me/interests")
    public ApiResponse<List<String>> interests(@AuthenticationPrincipal LoginUser user) {
        return ApiResponse.ok(userService.interests(user.getId()));
    }

    @PostMapping("/me/sms-code")
    public ApiResponse<Map<String, Object>> sendSmsCode(@AuthenticationPrincipal LoginUser user,
                                                        @RequestBody Map<String, Object> body) {
        String phone = str(body.get("phone"));
        smsService.sendCode(phone);
        return ApiResponse.ok(Map.of("message", "验证码已发送，5 分钟内有效", "phone", phone));
    }

    @PostMapping("/me/bind-phone")
    public ApiResponse<Map<String, Object>> bindPhone(@AuthenticationPrincipal LoginUser user,
                                                      @RequestBody Map<String, Object> body) {
        return ApiResponse.ok(userService.bindPhone(user.getId(), str(body.get("phone")), str(body.get("code"))));
    }

    @PostMapping("/me/verify")
    public ApiResponse<Map<String, Object>> verify(@AuthenticationPrincipal LoginUser user,
                                                   @RequestBody Map<String, Object> body) {
        return ApiResponse.ok(userService.verifyRealName(user.getId(), str(body.get("realName")),
                str(body.get("idCard")), str(body.get("phone")), str(body.get("code"))));
    }

    @GetMapping("/me/credit")
    public ApiResponse<Map<String, Object>> credit(@AuthenticationPrincipal LoginUser user) {
        return ApiResponse.ok(creditService.summary(userService.require(user.getId())));
    }

    @GetMapping("/me/credit/logs")
    public ApiResponse<PageResult<CreditLog>> creditLogs(@AuthenticationPrincipal LoginUser user,
                                                         @RequestParam(defaultValue = "1") int page,
                                                         @RequestParam(defaultValue = "10") int size) {
        return ApiResponse.ok(userService.creditLogs(user.getId(), page, size));
    }

    @GetMapping("/me/stats")
    public ApiResponse<Map<String, Object>> stats(@AuthenticationPrincipal LoginUser user) {
        return ApiResponse.ok(userService.stats(user.getId()));
    }

    @GetMapping("/{id}/profile")
    public ApiResponse<Map<String, Object>> profile(@PathVariable Long id) {
        return ApiResponse.ok(userService.otherProfile(id));
    }

    @PostMapping("/me/delete")
    public ApiResponse<Void> delete(@AuthenticationPrincipal LoginUser user) {
        userService.deleteAccount(user.getId());
        return ApiResponse.ok();
    }

    private String str(Object value) {
        return value == null ? null : String.valueOf(value);
    }
}
