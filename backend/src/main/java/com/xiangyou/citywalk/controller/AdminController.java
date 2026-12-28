package com.xiangyou.citywalk.controller;

import com.xiangyou.citywalk.common.ApiResponse;
import com.xiangyou.citywalk.common.PageResult;
import com.xiangyou.citywalk.entity.AuditLog;
import com.xiangyou.citywalk.security.LoginUser;
import com.xiangyou.citywalk.service.AdminService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin")
@RequiredArgsConstructor
@PreAuthorize("hasAnyRole('ADMIN','OPERATOR','AUDITOR')")
public class AdminController {

    private final AdminService adminService;

    @GetMapping("/dashboard/summary")
    public ApiResponse<Map<String, Object>> summary() {
        return ApiResponse.ok(adminService.summary());
    }

    @GetMapping("/dashboard/trend")
    public ApiResponse<Map<String, Object>> trend(@RequestParam(defaultValue = "7") int days) {
        return ApiResponse.ok(adminService.trend(days));
    }

    @GetMapping("/dashboard/heatmap")
    public ApiResponse<List<Map<String, Object>>> heatmap() {
        return ApiResponse.ok(adminService.heatmap());
    }

    @GetMapping("/dashboard/funnel")
    public ApiResponse<Map<String, Object>> funnel() {
        return ApiResponse.ok(adminService.funnel());
    }

    @GetMapping("/dashboard/recommend")
    public ApiResponse<Map<String, Object>> recommend() {
        return ApiResponse.ok(adminService.recommendDashboard());
    }

    @GetMapping("/users")
    public ApiResponse<PageResult<Map<String, Object>>> users(@RequestParam(required = false) String keyword,
                                                              @RequestParam(required = false) String role,
                                                              @RequestParam(required = false) String status,
                                                              @RequestParam(defaultValue = "1") int page,
                                                              @RequestParam(defaultValue = "10") int size) {
        return ApiResponse.ok(adminService.users(keyword, role, status, page, size));
    }

    @PutMapping("/users/{id}/status")
    @PreAuthorize("hasAnyRole('ADMIN','OPERATOR')")
    public ApiResponse<Void> userStatus(@AuthenticationPrincipal LoginUser admin, @PathVariable Long id,
                                        @RequestBody Map<String, Object> body) {
        adminService.setUserStatus(admin.getId(), id, String.valueOf(body.get("status")));
        return ApiResponse.ok();
    }

    @PostMapping("/users/{id}/credit")
    @PreAuthorize("hasAnyRole('ADMIN','OPERATOR')")
    public ApiResponse<Void> credit(@AuthenticationPrincipal LoginUser admin, @PathVariable Long id,
                                    @RequestBody Map<String, Object> body) {
        adminService.adjustCredit(admin.getId(), id, Integer.parseInt(String.valueOf(body.get("delta"))),
                body.get("reason") == null ? null : String.valueOf(body.get("reason")));
        return ApiResponse.ok();
    }

    @GetMapping("/routes")
    public ApiResponse<PageResult<Map<String, Object>>> routes(@RequestParam(required = false) String keyword,
                                                               @RequestParam(required = false) String status,
                                                               @RequestParam(required = false) Boolean official,
                                                               @RequestParam(defaultValue = "1") int page,
                                                               @RequestParam(defaultValue = "10") int size) {
        return ApiResponse.ok(adminService.routes(keyword, status, official, page, size));
    }

    @PostMapping("/routes/{id}/review")
    @PreAuthorize("hasAnyRole('ADMIN','OPERATOR')")
    public ApiResponse<Map<String, Object>> reviewCustomRoute(@AuthenticationPrincipal LoginUser admin,
                                                               @PathVariable Long id,
                                                               @RequestBody Map<String, Object> body) {
        boolean approve = Boolean.parseBoolean(String.valueOf(body.getOrDefault("approve", false)));
        String reason = body.get("reason") == null ? null : String.valueOf(body.get("reason"));
        return ApiResponse.ok(adminService.reviewCustomRoute(admin.getId(), id, approve, reason));
    }

    @PostMapping("/routes")
    @PreAuthorize("hasAnyRole('ADMIN','OPERATOR')")
    public ApiResponse<Map<String, Object>> createRoute(@AuthenticationPrincipal LoginUser admin,
                                                        @RequestBody Map<String, Object> body) {
        return ApiResponse.ok(adminService.saveRoute(admin.getId(), null, body));
    }

    @PutMapping("/routes/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','OPERATOR')")
    public ApiResponse<Map<String, Object>> updateRoute(@AuthenticationPrincipal LoginUser admin, @PathVariable Long id,
                                                        @RequestBody Map<String, Object> body) {
        return ApiResponse.ok(adminService.saveRoute(admin.getId(), id, body));
    }

    @PutMapping("/routes/{id}/status")
    @PreAuthorize("hasAnyRole('ADMIN','OPERATOR')")
    public ApiResponse<Void> routeStatus(@AuthenticationPrincipal LoginUser admin, @PathVariable Long id,
                                         @RequestBody Map<String, Object> body) {
        adminService.setRouteStatus(admin.getId(), id, String.valueOf(body.get("status")));
        return ApiResponse.ok();
    }

    @GetMapping("/posts")
    @PreAuthorize("hasAnyRole('ADMIN','AUDITOR')")
    public ApiResponse<PageResult<Map<String, Object>>> posts(@RequestParam(required = false) String status,
                                                              @RequestParam(defaultValue = "1") int page,
                                                              @RequestParam(defaultValue = "10") int size) {
        return ApiResponse.ok(adminService.posts(status, page, size));
    }

    @PutMapping("/posts/{id}/audit")
    @PreAuthorize("hasAnyRole('ADMIN','AUDITOR')")
    public ApiResponse<Void> auditPost(@AuthenticationPrincipal LoginUser admin, @PathVariable Long id,
                                       @RequestBody Map<String, Object> body) {
        adminService.auditPost(admin.getId(), id, String.valueOf(body.get("status")),
                body.get("reason") == null ? null : String.valueOf(body.get("reason")));
        return ApiResponse.ok();
    }

    @GetMapping("/reports")
    @PreAuthorize("hasAnyRole('ADMIN','AUDITOR')")
    public ApiResponse<PageResult<Map<String, Object>>> reports(@RequestParam(required = false) String status,
                                                                @RequestParam(defaultValue = "1") int page,
                                                                @RequestParam(defaultValue = "10") int size) {
        return ApiResponse.ok(adminService.reports(status, page, size));
    }

    @PutMapping("/reports/{id}/handle")
    @PreAuthorize("hasAnyRole('ADMIN','AUDITOR')")
    public ApiResponse<Void> handleReport(@AuthenticationPrincipal LoginUser admin, @PathVariable Long id,
                                          @RequestBody Map<String, Object> body) {
        Integer delta = body.get("creditDelta") == null ? 0 : Integer.parseInt(String.valueOf(body.get("creditDelta")));
        adminService.handleReport(admin.getId(), id, body.get("result") == null ? null : String.valueOf(body.get("result")),
                delta, body.get("status") == null ? "RESOLVED" : String.valueOf(body.get("status")),
                body.get("action") == null ? null : String.valueOf(body.get("action")));
        return ApiResponse.ok();
    }

    @GetMapping("/teams")
    public ApiResponse<List<Map<String, Object>>> teams(@RequestParam(required = false) String status) {
        return ApiResponse.ok(adminService.teams(status));
    }

    @PostMapping("/teams/{id}/intervene")
    @PreAuthorize("hasAnyRole('ADMIN','OPERATOR')")
    public ApiResponse<Void> intervene(@AuthenticationPrincipal LoginUser admin, @PathVariable Long id,
                                       @RequestBody Map<String, Object> body) {
        adminService.interveneTeam(admin.getId(), id, String.valueOf(body.getOrDefault("action", "WARN")),
                body.get("reason") == null ? null : String.valueOf(body.get("reason")));
        return ApiResponse.ok();
    }

    @GetMapping("/merchants")
    public ApiResponse<PageResult<Map<String, Object>>> merchants(@RequestParam(required = false) String keyword,
                                                                  @RequestParam(defaultValue = "1") int page,
                                                                  @RequestParam(defaultValue = "10") int size) {
        return ApiResponse.ok(adminService.merchants(keyword, page, size));
    }

    @PostMapping("/merchants")
    @PreAuthorize("hasAnyRole('ADMIN','OPERATOR')")
    public ApiResponse<Map<String, Object>> createMerchant(@AuthenticationPrincipal LoginUser admin,
                                                           @RequestBody Map<String, Object> body) {
        return ApiResponse.ok(adminService.saveMerchant(admin.getId(), null, body));
    }

    @PutMapping("/merchants/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','OPERATOR')")
    public ApiResponse<Map<String, Object>> updateMerchant(@AuthenticationPrincipal LoginUser admin, @PathVariable Long id,
                                                           @RequestBody Map<String, Object> body) {
        return ApiResponse.ok(adminService.saveMerchant(admin.getId(), id, body));
    }

    @GetMapping("/coupons")
    public ApiResponse<PageResult<Map<String, Object>>> coupons(@RequestParam(required = false) Long merchantId,
                                                                @RequestParam(defaultValue = "1") int page,
                                                                @RequestParam(defaultValue = "10") int size) {
        return ApiResponse.ok(adminService.coupons(merchantId, page, size));
    }

    @PostMapping("/coupons")
    @PreAuthorize("hasAnyRole('ADMIN','OPERATOR')")
    public ApiResponse<Map<String, Object>> createCoupon(@AuthenticationPrincipal LoginUser admin,
                                                         @RequestBody Map<String, Object> body) {
        return ApiResponse.ok(adminService.saveCoupon(admin.getId(), null, body));
    }

    @PutMapping("/coupons/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','OPERATOR')")
    public ApiResponse<Map<String, Object>> updateCoupon(@AuthenticationPrincipal LoginUser admin, @PathVariable Long id,
                                                         @RequestBody Map<String, Object> body) {
        return ApiResponse.ok(adminService.saveCoupon(admin.getId(), id, body));
    }

    @GetMapping("/settlements")
    public ApiResponse<PageResult<Map<String, Object>>> settlements(@RequestParam(required = false) Long merchantId,
                                                                    @RequestParam(required = false) String status,
                                                                    @RequestParam(defaultValue = "1") int page,
                                                                    @RequestParam(defaultValue = "10") int size) {
        return ApiResponse.ok(adminService.settlements(merchantId, status, page, size));
    }

    @PostMapping("/settlements/generate")
    @PreAuthorize("hasAnyRole('ADMIN','OPERATOR')")
    public ApiResponse<Map<String, Object>> generateSettlement(@AuthenticationPrincipal LoginUser admin,
                                                               @RequestBody Map<String, Object> body) {
        return ApiResponse.ok(adminService.generateSettlement(admin.getId(),
                Long.valueOf(String.valueOf(body.get("merchantId"))),
                body.get("start") == null ? null : String.valueOf(body.get("start")),
                body.get("end") == null ? null : String.valueOf(body.get("end"))));
    }

    @PutMapping("/settlements/{id}/pay")
    @PreAuthorize("hasAnyRole('ADMIN','OPERATOR')")
    public ApiResponse<Void> paySettlement(@AuthenticationPrincipal LoginUser admin, @PathVariable Long id) {
        adminService.paySettlement(admin.getId(), id);
        return ApiResponse.ok();
    }

    @GetMapping("/configs")
    public ApiResponse<Map<String, String>> configs() {
        return ApiResponse.ok(adminService.configs());
    }

    @PutMapping("/configs")
    @PreAuthorize("hasRole('ADMIN')")
    public ApiResponse<Map<String, String>> saveConfigs(@AuthenticationPrincipal LoginUser admin,
                                                        @RequestBody Map<String, Object> body) {
        return ApiResponse.ok(adminService.saveConfigs(admin.getId(), body));
    }

    @GetMapping("/audit-logs")
    public ApiResponse<PageResult<AuditLog>> auditLogs(@RequestParam(defaultValue = "1") int page,
                                                        @RequestParam(defaultValue = "10") int size) {
        return ApiResponse.ok(adminService.auditLogs(page, size));
    }
}
