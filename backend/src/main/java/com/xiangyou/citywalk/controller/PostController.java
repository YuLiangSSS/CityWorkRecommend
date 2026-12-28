package com.xiangyou.citywalk.controller;

import com.xiangyou.citywalk.common.ApiResponse;
import com.xiangyou.citywalk.common.PageResult;
import com.xiangyou.citywalk.security.LoginUser;
import com.xiangyou.citywalk.service.PostService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class PostController {

    private final PostService postService;

    @GetMapping("/posts")
    public ApiResponse<PageResult<Map<String, Object>>> list(@AuthenticationPrincipal LoginUser user,
                                                             @RequestParam(required = false) String topic,
                                                             @RequestParam(required = false) Long routeId,
                                                             @RequestParam(required = false) Long userId,
                                                             @RequestParam(defaultValue = "1") int page,
                                                             @RequestParam(defaultValue = "10") int size) {
        return ApiResponse.ok(postService.list(topic, routeId, userId, user == null ? null : user.getId(), page, size));
    }

    @PostMapping("/posts")
    public ApiResponse<Map<String, Object>> create(@AuthenticationPrincipal LoginUser user,
                                                   @RequestBody Map<String, Object> body) {
        return ApiResponse.ok(postService.create(user.getId(), body));
    }

    @GetMapping("/posts/{id}")
    public ApiResponse<Map<String, Object>> detail(@AuthenticationPrincipal LoginUser user, @PathVariable Long id) {
        return ApiResponse.ok(postService.detail(id, user == null ? null : user.getId()));
    }

    @PostMapping("/posts/{id}/like")
    public ApiResponse<Map<String, Object>> like(@AuthenticationPrincipal LoginUser user, @PathVariable Long id) {
        return ApiResponse.ok(postService.like(user.getId(), id));
    }

    @GetMapping("/posts/{id}/comments")
    public ApiResponse<PageResult<Map<String, Object>>> comments(@AuthenticationPrincipal LoginUser user,
                                                                 @PathVariable Long id,
                                                                 @RequestParam(defaultValue = "1") int page,
                                                                 @RequestParam(defaultValue = "10") int size) {
        return ApiResponse.ok(postService.comments(id, user == null ? null : user.getId(), page, size));
    }

    @PostMapping("/posts/{id}/comments")
    public ApiResponse<Map<String, Object>> comment(@AuthenticationPrincipal LoginUser user, @PathVariable Long id,
                                                    @RequestBody Map<String, Object> body) {
        Long parentId = body.get("parentId") == null ? null : Long.valueOf(String.valueOf(body.get("parentId")));
        return ApiResponse.ok(postService.comment(user.getId(), id, String.valueOf(body.getOrDefault("content", "")), parentId));
    }

    @PostMapping("/posts/{id}/repost")
    public ApiResponse<Map<String, Object>> repost(@AuthenticationPrincipal LoginUser user, @PathVariable Long id,
                                                   @RequestBody(required = false) Map<String, Object> body) {
        return ApiResponse.ok(postService.repost(user.getId(), id,
                body == null ? null : String.valueOf(body.getOrDefault("comment", ""))));
    }

    @GetMapping("/topics")
    public ApiResponse<List<Map<String, Object>>> topics() {
        return ApiResponse.ok(postService.topics());
    }

    @GetMapping("/topics/{topic}/posts")
    public ApiResponse<PageResult<Map<String, Object>>> topicPosts(@AuthenticationPrincipal LoginUser user,
                                                                   @PathVariable String topic,
                                                                   @RequestParam(defaultValue = "1") int page,
                                                                   @RequestParam(defaultValue = "10") int size) {
        return ApiResponse.ok(postService.list(topic, null, null, user == null ? null : user.getId(), page, size));
    }
}
