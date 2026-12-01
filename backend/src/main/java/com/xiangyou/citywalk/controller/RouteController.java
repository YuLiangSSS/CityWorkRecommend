package com.xiangyou.citywalk.controller;

import com.xiangyou.citywalk.common.ApiResponse;
import com.xiangyou.citywalk.common.PageResult;
import com.xiangyou.citywalk.security.LoginUser;
import com.xiangyou.citywalk.service.RouteService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/routes")
@RequiredArgsConstructor
public class RouteController {

    private final RouteService routeService;

    @GetMapping("/recommend")
    public ApiResponse<List<Map<String, Object>>> recommend(@AuthenticationPrincipal LoginUser user,
                                                            @RequestParam(required = false) Double lat,
                                                            @RequestParam(required = false) Double lng,
                                                            @RequestParam(defaultValue = "6") int limit) {
        return ApiResponse.ok(routeService.recommend(user == null ? 0L : user.getId(), lat, lng, limit));
    }

    @GetMapping("/hot")
    public ApiResponse<List<Map<String, Object>>> hot(@RequestParam(defaultValue = "10") int limit,
                                                      @RequestParam(required = false) Double lat,
                                                      @RequestParam(required = false) Double lng) {
        return ApiResponse.ok(routeService.hot(limit, lat, lng));
    }

    @GetMapping("/search")
    public ApiResponse<PageResult<Map<String, Object>>> search(@RequestParam(required = false) String keyword,
                                                               @RequestParam(required = false) String city,
                                                               @RequestParam(required = false) String distance,
                                                               @RequestParam(required = false) String duration,
                                                               @RequestParam(required = false) String difficulty,
                                                               @RequestParam(required = false) String tag,
                                                               @RequestParam(required = false) Double lat,
                                                               @RequestParam(required = false) Double lng,
                                                               @RequestParam(defaultValue = "1") int page,
                                                               @RequestParam(defaultValue = "10") int size) {
        return ApiResponse.ok(routeService.search(keyword, city, distance, duration, difficulty, tag, lat, lng, page, size));
    }

    @GetMapping("/favorites")
    public ApiResponse<PageResult<Map<String, Object>>> favorites(@AuthenticationPrincipal LoginUser user,
                                                                  @RequestParam(required = false) Double lat,
                                                                  @RequestParam(required = false) Double lng,
                                                                  @RequestParam(defaultValue = "1") int page,
                                                                  @RequestParam(defaultValue = "10") int size) {
        return ApiResponse.ok(routeService.favorites(user.getId(), lat, lng, page, size));
    }

    @GetMapping("/{id}")
    public ApiResponse<Map<String, Object>> detail(@AuthenticationPrincipal LoginUser user,
                                                   @PathVariable Long id,
                                                   @RequestParam(required = false) Double lat,
                                                   @RequestParam(required = false) Double lng) {
        routeService.recordView(user == null ? 0L : user.getId(), id);
        return ApiResponse.ok(routeService.detail(id, user == null ? 0L : user.getId(), lat, lng));
    }

    @PostMapping("/{id}/view")
    public ApiResponse<Void> view(@AuthenticationPrincipal LoginUser user, @PathVariable Long id) {
        if (user != null) routeService.recordView(user.getId(), id);
        return ApiResponse.ok();
    }

    @PostMapping("/{id}/favorite")
    public ApiResponse<Void> favorite(@AuthenticationPrincipal LoginUser user, @PathVariable Long id) {
        routeService.favorite(user.getId(), id, true);
        return ApiResponse.ok();
    }

    @DeleteMapping("/{id}/favorite")
    public ApiResponse<Void> unfavorite(@AuthenticationPrincipal LoginUser user, @PathVariable Long id) {
        routeService.favorite(user.getId(), id, false);
        return ApiResponse.ok();
    }

    @GetMapping("/{id}/share-poster")
    public ApiResponse<Map<String, Object>> sharePoster(@PathVariable Long id) {
        return ApiResponse.ok(routeService.sharePoster(id));
    }

    @GetMapping("/{id}/checkin-state")
    public ApiResponse<Map<String, Object>> checkinState(@AuthenticationPrincipal LoginUser user, @PathVariable Long id) {
        return ApiResponse.ok(routeService.checkinState(id, user.getId()));
    }
}
