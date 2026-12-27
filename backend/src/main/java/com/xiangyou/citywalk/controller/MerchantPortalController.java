package com.xiangyou.citywalk.controller;

import com.xiangyou.citywalk.common.ApiResponse;
import com.xiangyou.citywalk.security.LoginUser;
import com.xiangyou.citywalk.service.MerchantPortalService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/merchant")
@RequiredArgsConstructor
@PreAuthorize("hasRole('MERCHANT')")
public class MerchantPortalController {

    private final MerchantPortalService merchantPortalService;

    @GetMapping("/profile")
    public ApiResponse<Map<String, Object>> profile(@AuthenticationPrincipal LoginUser user) {
        return ApiResponse.ok(merchantPortalService.profile(user.getId()));
    }

    @GetMapping("/dashboard")
    public ApiResponse<Map<String, Object>> dashboard(@AuthenticationPrincipal LoginUser user) {
        return ApiResponse.ok(merchantPortalService.dashboard(user.getId()));
    }

    @GetMapping("/coupons")
    public ApiResponse<List<Map<String, Object>>> coupons(@AuthenticationPrincipal LoginUser user) {
        return ApiResponse.ok(merchantPortalService.coupons(user.getId()));
    }

    @PostMapping("/coupons")
    public ApiResponse<Map<String, Object>> createCoupon(@AuthenticationPrincipal LoginUser user,
                                                         @RequestBody Map<String, Object> body) {
        return ApiResponse.ok(merchantPortalService.saveCoupon(user.getId(), null, body));
    }

    @PutMapping("/coupons/{id}")
    public ApiResponse<Map<String, Object>> updateCoupon(@AuthenticationPrincipal LoginUser user, @PathVariable Long id,
                                                         @RequestBody Map<String, Object> body) {
        return ApiResponse.ok(merchantPortalService.saveCoupon(user.getId(), id, body));
    }

    @PutMapping("/coupons/{id}/status")
    public ApiResponse<Map<String, Object>> couponStatus(@AuthenticationPrincipal LoginUser user, @PathVariable Long id,
                                                         @RequestBody Map<String, Object> body) {
        return ApiResponse.ok(merchantPortalService.setStatus(user.getId(), id, String.valueOf(body.get("status"))));
    }

    @GetMapping("/settlements")
    public ApiResponse<List<Map<String, Object>>> settlements(@AuthenticationPrincipal LoginUser user) {
        return ApiResponse.ok(merchantPortalService.settlements(user.getId()));
    }
}
