package com.xiangyou.citywalk.controller;

import com.xiangyou.citywalk.common.ApiResponse;
import com.xiangyou.citywalk.security.LoginUser;
import com.xiangyou.citywalk.service.CheckinService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class CheckinController {

    private final CheckinService checkinService;

    @PostMapping("/checkins")
    public ApiResponse<Map<String, Object>> checkin(@AuthenticationPrincipal LoginUser user,
                                                    @RequestBody Map<String, Object> body) {
        return ApiResponse.ok(checkinService.checkin(user.getId(), body));
    }

    @GetMapping("/checkins/my")
    public ApiResponse<List<Map<String, Object>>> my(@AuthenticationPrincipal LoginUser user,
                                                     @RequestParam(required = false) Long routeId) {
        return ApiResponse.ok(checkinService.my(user.getId(), routeId));
    }

    @GetMapping("/checkins/route/{routeId}/progress")
    public ApiResponse<Map<String, Object>> progress(@AuthenticationPrincipal LoginUser user,
                                                     @PathVariable Long routeId) {
        return ApiResponse.ok(checkinService.progress(user.getId(), routeId));
    }

    @GetMapping("/footprints/map")
    public ApiResponse<Map<String, Object>> footprints(@AuthenticationPrincipal LoginUser user,
                                                       @RequestParam(required = false) Long userId) {
        return ApiResponse.ok(checkinService.footprints(userId == null ? user.getId() : userId));
    }
}
