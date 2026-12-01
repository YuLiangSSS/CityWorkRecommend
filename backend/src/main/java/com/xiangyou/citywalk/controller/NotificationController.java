package com.xiangyou.citywalk.controller;

import com.xiangyou.citywalk.common.ApiResponse;
import com.xiangyou.citywalk.common.PageResult;
import com.xiangyou.citywalk.entity.Notification;
import com.xiangyou.citywalk.security.LoginUser;
import com.xiangyou.citywalk.service.NotificationService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/notifications")
@RequiredArgsConstructor
public class NotificationController {

    private final NotificationService notificationService;

    @GetMapping
    public ApiResponse<PageResult<Notification>> list(@AuthenticationPrincipal LoginUser user,
                                                      @RequestParam(defaultValue = "1") int page,
                                                      @RequestParam(defaultValue = "10") int size) {
        return ApiResponse.ok(notificationService.list(user.getId(), page, size));
    }

    @GetMapping("/unread-count")
    public ApiResponse<Long> unread(@AuthenticationPrincipal LoginUser user) {
        return ApiResponse.ok(notificationService.unread(user.getId()));
    }

    @PutMapping("/{id}/read")
    public ApiResponse<Void> read(@AuthenticationPrincipal LoginUser user, @PathVariable Long id) {
        notificationService.read(user.getId(), id);
        return ApiResponse.ok();
    }

    @PutMapping("/read-all")
    public ApiResponse<Void> readAll(@AuthenticationPrincipal LoginUser user) {
        notificationService.readAll(user.getId());
        return ApiResponse.ok();
    }
}
