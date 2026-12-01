package com.xiangyou.citywalk.controller;

import com.xiangyou.citywalk.common.ApiResponse;
import com.xiangyou.citywalk.security.LoginUser;
import com.xiangyou.citywalk.service.CommercialService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class CommercialController {

    private final CommercialService commercialService;

    @GetMapping("/merchants")
    public ApiResponse<List<Map<String, Object>>> merchants(@RequestParam(required = false) Double lat,
                                                            @RequestParam(required = false) Double lng,
                                                            @RequestParam(required = false) String category) {
        return ApiResponse.ok(commercialService.merchants(lat, lng, category));
    }

    @GetMapping("/coupons/nearby")
    public ApiResponse<List<Map<String, Object>>> nearby(@AuthenticationPrincipal LoginUser user,
                                                         @RequestParam(required = false) Long spotId,
                                                         @RequestParam(required = false) Double lat,
                                                         @RequestParam(required = false) Double lng) {
        return ApiResponse.ok(commercialService.nearbyCoupons(user == null ? null : user.getId(), spotId, lat, lng));
    }

    @PostMapping("/coupons/{id}/claim")
    public ApiResponse<Map<String, Object>> claim(@AuthenticationPrincipal LoginUser user, @PathVariable Long id) {
        return ApiResponse.ok(commercialService.claim(user.getId(), id));
    }

    @GetMapping("/users/me/coupons")
    public ApiResponse<List<Map<String, Object>>> myCoupons(@AuthenticationPrincipal LoginUser user,
                                                            @RequestParam(required = false) String status) {
        return ApiResponse.ok(commercialService.myCoupons(user.getId(), status));
    }

    @PostMapping("/coupons/{id}/use")
    public ApiResponse<Map<String, Object>> use(@AuthenticationPrincipal LoginUser user, @PathVariable Long id,
                                                @RequestBody(required = false) Map<String, Object> body) {
        String code = body == null ? null : String.valueOf(body.getOrDefault("code", ""));
        return ApiResponse.ok(commercialService.use(user.getId(), id, code));
    }

    @GetMapping("/membership/plans")
    public ApiResponse<List<Map<String, Object>>> plans() {
        return ApiResponse.ok(commercialService.membershipPlans());
    }

    @PostMapping("/membership/orders")
    public ApiResponse<Map<String, Object>> order(@AuthenticationPrincipal LoginUser user,
                                                  @RequestBody Map<String, Object> body) {
        return ApiResponse.ok(commercialService.createOrder(user.getId(), String.valueOf(body.get("planId"))));
    }

    @GetMapping("/users/me/membership")
    public ApiResponse<Map<String, Object>> membership(@AuthenticationPrincipal LoginUser user) {
        return ApiResponse.ok(commercialService.membership(user.getId()));
    }
}
