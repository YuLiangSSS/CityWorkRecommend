package com.xiangyou.citywalk.controller;

import com.xiangyou.citywalk.common.ApiResponse;
import com.xiangyou.citywalk.security.LoginUser;
import com.xiangyou.citywalk.service.CustomRouteService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/custom-routes")
@RequiredArgsConstructor
public class CustomRouteController {

    private final CustomRouteService customRouteService;

    @GetMapping("/quota")
    public ApiResponse<Map<String, Object>> quota(@AuthenticationPrincipal LoginUser user) {
        return ApiResponse.ok(customRouteService.quota(user.getId()));
    }

    @GetMapping("/mine")
    public ApiResponse<List<Map<String, Object>>> mine(@AuthenticationPrincipal LoginUser user) {
        return ApiResponse.ok(customRouteService.mine(user.getId()));
    }

    @PostMapping
    public ApiResponse<Map<String, Object>> submit(@AuthenticationPrincipal LoginUser user,
                                                    @RequestBody Map<String, Object> body) {
        return ApiResponse.ok(customRouteService.submit(user.getId(), body));
    }
}
