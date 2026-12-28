package com.xiangyou.citywalk.controller;

import com.xiangyou.citywalk.common.ApiResponse;
import com.xiangyou.citywalk.common.PageResult;
import com.xiangyou.citywalk.entity.ChatMessage;
import com.xiangyou.citywalk.security.LoginUser;
import com.xiangyou.citywalk.service.TeamService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/teams")
@RequiredArgsConstructor
public class TeamController {

    private final TeamService teamService;

    @GetMapping
    public ApiResponse<PageResult<Map<String, Object>>> list(@RequestParam(required = false) String status,
                                                             @RequestParam(required = false) Long routeId,
                                                             @RequestParam(required = false) String city,
                                                             @RequestParam(defaultValue = "1") int page,
                                                             @RequestParam(defaultValue = "10") int size) {
        return ApiResponse.ok(teamService.list(status, routeId, city, page, size));
    }

    @GetMapping("/mine")
    public ApiResponse<PageResult<Map<String, Object>>> mine(@AuthenticationPrincipal LoginUser user,
                                                             @RequestParam(defaultValue = "1") int page,
                                                             @RequestParam(defaultValue = "10") int size) {
        return ApiResponse.ok(teamService.mine(user.getId(), page, size));
    }

    @PostMapping
    public ApiResponse<Map<String, Object>> create(@AuthenticationPrincipal LoginUser user,
                                                   @RequestBody Map<String, Object> body) {
        return ApiResponse.ok(teamService.create(user.getId(), body));
    }

    @GetMapping("/{id}")
    public ApiResponse<Map<String, Object>> detail(@AuthenticationPrincipal LoginUser user, @PathVariable Long id) {
        return ApiResponse.ok(teamService.detail(id, user == null ? 0L : user.getId()));
    }

    @PostMapping("/{id}/join")
    public ApiResponse<Map<String, Object>> join(@AuthenticationPrincipal LoginUser user, @PathVariable Long id,
                                                 @RequestBody(required = false) Map<String, Object> body) {
        String message = body == null ? null : String.valueOf(body.getOrDefault("message", ""));
        return ApiResponse.ok(teamService.join(user.getId(), id, message));
    }

    @GetMapping("/{id}/applications")
    public ApiResponse<List<Map<String, Object>>> applications(@AuthenticationPrincipal LoginUser user, @PathVariable Long id) {
        Map<String, Object> detail = teamService.detail(id, user.getId());
        return ApiResponse.ok((List<Map<String, Object>>) detail.get("applications"));
    }

    @PostMapping("/{id}/approve")
    public ApiResponse<Map<String, Object>> approve(@AuthenticationPrincipal LoginUser user, @PathVariable Long id,
                                                    @RequestBody Map<String, Object> body) {
        Long memberId = Long.valueOf(String.valueOf(body.get("memberId")));
        boolean approve = Boolean.parseBoolean(String.valueOf(body.getOrDefault("approve", true)));
        return ApiResponse.ok(teamService.approve(user.getId(), id, memberId, approve, str(body.get("reason"))));
    }

    @PostMapping("/{id}/leave")
    public ApiResponse<Map<String, Object>> leave(@AuthenticationPrincipal LoginUser user, @PathVariable Long id) {
        return ApiResponse.ok(teamService.leave(user.getId(), id));
    }

    @PostMapping("/{id}/dissolve")
    public ApiResponse<Map<String, Object>> dissolve(@AuthenticationPrincipal LoginUser user, @PathVariable Long id,
                                                     @RequestBody(required = false) Map<String, Object> body) {
        return ApiResponse.ok(teamService.dissolve(user.getId(), id, body == null ? null : str(body.get("reason"))));
    }

    @PostMapping("/{id}/start")
    public ApiResponse<Map<String, Object>> start(@AuthenticationPrincipal LoginUser user, @PathVariable Long id) {
        return ApiResponse.ok(teamService.start(user.getId(), id));
    }

    @PostMapping("/{id}/finish")
    public ApiResponse<Map<String, Object>> finish(@AuthenticationPrincipal LoginUser user, @PathVariable Long id) {
        return ApiResponse.ok(teamService.finish(user.getId(), id));
    }

    @PostMapping("/{id}/review")
    public ApiResponse<Map<String, Object>> review(@AuthenticationPrincipal LoginUser user, @PathVariable Long id,
                                                   @RequestBody Map<String, Object> body) {
        Long target = Long.valueOf(String.valueOf(body.get("targetUserId")));
        int rating = Integer.parseInt(String.valueOf(body.getOrDefault("rating", 5)));
        return ApiResponse.ok(teamService.review(user.getId(), id, target, rating, str(body.get("content"))));
    }

    @GetMapping("/{id}/reviews")
    public ApiResponse<List<Map<String, Object>>> reviews(@PathVariable Long id) {
        return ApiResponse.ok(teamService.reviews(id));
    }

    @GetMapping("/{id}/messages")
    public ApiResponse<List<ChatMessage>> messages(@AuthenticationPrincipal LoginUser user, @PathVariable Long id,
                                                   @RequestParam(required = false) Long before,
                                                   @RequestParam(defaultValue = "50") int size) {
        return ApiResponse.ok(teamService.messages(id, user.getId(), before, size));
    }

    @PostMapping("/{id}/messages")
    public ApiResponse<ChatMessage> send(@AuthenticationPrincipal LoginUser user, @PathVariable Long id,
                                         @RequestBody Map<String, Object> body) {
        Integer durationMs = null;
        if (body.get("durationMs") != null) {
            try { durationMs = (int) Double.parseDouble(String.valueOf(body.get("durationMs"))); } catch (Exception ignored) {}
        }
        return ApiResponse.ok(teamService.sendMessage(id, user.getId(),
                str(body.get("type")), str(body.get("content")), durationMs));
    }

    private String str(Object value) {
        return value == null ? null : String.valueOf(value);
    }
}
