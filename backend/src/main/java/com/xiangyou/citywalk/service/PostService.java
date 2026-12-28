package com.xiangyou.citywalk.service;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.xiangyou.citywalk.common.BizException;
import com.xiangyou.citywalk.common.PageResult;
import com.xiangyou.citywalk.entity.*;
import com.xiangyou.citywalk.mapper.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class PostService {

    private final PostMapper postMapper;
    private final PostLikeMapper likeMapper;
    private final PostCommentMapper commentMapper;
    private final AppUserMapper userMapper;
    private final RouteMapper routeMapper;
    private final DfaFilter dfaFilter;
    private final ContentModerationService contentModerationService;
    private final NotificationService notificationService;
    private final UserBlockService userBlockService;
    private final SysConfigMapper configMapper;
    private final ObjectMapper objectMapper;

    public PageResult<Map<String, Object>> list(String topic, Long routeId, Long userId, Long viewerId,
                                                int page, int size) {
        LambdaQueryWrapper<Post> q = new LambdaQueryWrapper<Post>().eq(Post::getStatus, "PUBLISHED")
                .orderByDesc(Post::getCreatedAt);
        if (topic != null && !topic.isBlank()) q.eq(Post::getTopic, normalizeTopic(topic));
        if (routeId != null) q.eq(Post::getRouteId, routeId);
        if (userId != null) q.eq(Post::getUserId, userId);
        if (viewerId != null) {
            List<Long> blockedIds = userBlockService.blockedIds(viewerId);
            if (!blockedIds.isEmpty()) q.notIn(Post::getUserId, blockedIds);
        }
        Page<Post> p = postMapper.selectPage(new Page<>(page, size), q);
        return PageResult.of(p.getRecords().stream().map(post -> view(post, viewerId, true)).collect(Collectors.toList()),
                p.getTotal(), page, size);
    }

    @Transactional
    public Map<String, Object> create(Long userId, Map<String, Object> body) {
        String content = str(body.get("content"));
        if (content == null || content.trim().length() < 2) throw new BizException("写点什么再发布吧");
        if (content.length() > 3000) throw new BizException("内容最多 3000 字");
        long recent = postMapper.selectCount(new LambdaQueryWrapper<Post>()
                .eq(Post::getUserId, userId).ge(Post::getCreatedAt, LocalDateTime.now().minusHours(1)));
        long limit = configInt("post.rateLimitPerHour", 5);
        if (recent >= limit) throw new BizException("发布太频繁了，休息一下再来");
        List<Post> last = postMapper.selectList(new LambdaQueryWrapper<Post>()
                .eq(Post::getUserId, userId).orderByDesc(Post::getCreatedAt).last("limit 5"));
        if (last.stream().anyMatch(p -> content.trim().equals(p.getContent()))) {
            throw new BizException("请勿重复发布相同内容");
        }
        List<String> images = stringList(body.get("images"));
        List<String> hits = dfaFilter.match(content);
        Map<String, Object> moderation = contentModerationService.checkText(content);
        String moderationStatus = String.valueOf(moderation.getOrDefault("status", "NOT_CONFIGURED"));
        Map<String, Object> imageModeration = contentModerationService.checkImages(images);
        String imageModerationStatus = String.valueOf(imageModeration.getOrDefault("status", "NOT_CONFIGURED"));
        boolean textModerationBlock = "BLOCK".equals(moderationStatus) || !hits.isEmpty();
        boolean imageModerationBlock = "BLOCK".equals(imageModerationStatus);
        boolean autoRejected = textModerationBlock || imageModerationBlock;
        boolean textModerationHold = "REVIEW".equals(moderationStatus) || "ERROR".equals(moderationStatus);
        boolean imageModerationHold = "REVIEW".equals(imageModerationStatus) || "ERROR".equals(imageModerationStatus);
        boolean moderationHold = textModerationHold || imageModerationHold;
        Post post = new Post();
        post.setUserId(userId);
        post.setRouteId(longVal(body.get("routeId")));
        post.setContent(content.trim());
        post.setImages(writeImages(images.stream().limit(9).collect(Collectors.toList())));
        post.setTopic(normalizeTopic(str(body.get("topic"))));
        if (autoRejected) {
            post.setStatus("REJECTED");
            post.setAuditReason("自动内容审核未通过：" + (hits.isEmpty() ? moderationStatus : "命中敏感词：" + String.join("、", hits)));
        } else if (moderationHold) {
            post.setStatus("PENDING");
            String textReason = textModerationHold ? ("文本 " + moderationStatus
                    + (moderation.get("label") == null ? "" : "：" + moderation.get("label"))
                    + (moderation.get("score") == null ? "" : "（" + moderation.get("score") + "分）")) : "";
            String imageReason = imageModerationHold ? ("图片 " + imageModerationStatus) : "";
            post.setAuditReason("腾讯云数据万象内容审核 " + String.join("；", Arrays.asList(textReason, imageReason)));
        } else {
            // 自动内容审核 pass：直接成为「已通过」，管理员无需逐条点通过。
            post.setStatus("PUBLISHED");
            post.setAuditReason("自动内容审核通过");
        }
        post.setLikeCount(0);
        post.setCommentCount(0);
        post.setRepostCount(0);
        post.setCreatedAt(LocalDateTime.now());
        postMapper.insert(post);
        Map<String, Object> result = view(post, userId, true);
        result.put("auditStatus", post.getStatus());
        result.put("auditMessage", "PUBLISHED".equals(post.getStatus()) ? "发布成功（自动内容审核通过）" : ("REJECTED".equals(post.getStatus()) ? "自动内容审核未通过" : "内容已转人工审核"));
        result.put("moderationStatus", moderationStatus);
        result.put("moderation", moderation);
        result.put("imageModerationStatus", imageModerationStatus);
        result.put("imageModeration", imageModeration);
        return result;
    }

    public Map<String, Object> detail(Long id, Long viewerId) {
        Post post = postMapper.selectById(id);
        if (post == null || (!"PUBLISHED".equals(post.getStatus()) && !post.getUserId().equals(viewerId))) {
            throw new BizException(404, "动态不存在");
        }
        if (viewerId != null && userBlockService.isBlocked(viewerId, post.getUserId())) {
            throw new BizException(404, "动态不存在");
        }
        Map<String, Object> view = view(post, viewerId, true);
        view.put("comments", comments(id, viewerId, 1, 20).getRecords());
        return view;
    }

    @Transactional
    public Map<String, Object> like(Long userId, Long postId) {
        Post post = requirePublished(postId);
        if (userBlockService.isBlocked(userId, post.getUserId())) throw new BizException(403, "你已拉黑该作者，无法互动");
        PostLike existing = likeMapper.selectOne(new LambdaQueryWrapper<PostLike>()
                .eq(PostLike::getPostId, postId).eq(PostLike::getUserId, userId));
        boolean liked;
        if (existing == null) {
            PostLike like = new PostLike();
            like.setPostId(postId);
            like.setUserId(userId);
            like.setCreatedAt(LocalDateTime.now());
            likeMapper.insert(like);
            post.setLikeCount((post.getLikeCount() == null ? 0 : post.getLikeCount()) + 1);
            liked = true;
            if (!post.getUserId().equals(userId)) {
                notificationService.send(post.getUserId(), "LIKE", "收到一个赞", "有人赞了你的动态。");
            }
        } else {
            likeMapper.deleteById(existing.getId());
            post.setLikeCount(Math.max(0, (post.getLikeCount() == null ? 0 : post.getLikeCount()) - 1));
            liked = false;
        }
        postMapper.updateById(post);
        return Map.of("liked", liked, "likeCount", post.getLikeCount());
    }

    public PageResult<Map<String, Object>> comments(Long postId, int page, int size) {
        return comments(postId, null, page, size);
    }

    public PageResult<Map<String, Object>> comments(Long postId, Long viewerId, int page, int size) {
        LambdaQueryWrapper<PostComment> commentQuery = new LambdaQueryWrapper<PostComment>()
                .eq(PostComment::getPostId, postId)
                .eq(PostComment::getStatus, "PUBLISHED")
                .orderByAsc(PostComment::getCreatedAt);
        if (viewerId != null) {
            List<Long> blockedIds = userBlockService.blockedIds(viewerId);
            if (!blockedIds.isEmpty()) commentQuery.notIn(PostComment::getUserId, blockedIds);
        }
        Page<PostComment> p = commentMapper.selectPage(new Page<>(page, size),
                commentQuery);
        List<Map<String, Object>> records = p.getRecords().stream().map(c -> {
            AppUser u = userMapper.selectById(c.getUserId());
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("id", c.getId());
            m.put("content", c.getContent());
            m.put("parentId", c.getParentId());
            m.put("createdAt", c.getCreatedAt());
            m.put("user", u == null ? null : Map.of("id", u.getId(), "nickname", u.getNickname(), "avatar", u.getAvatar()));
            return m;
        }).collect(Collectors.toList());
        return PageResult.of(records, p.getTotal(), page, size);
    }

    @Transactional
    public Map<String, Object> comment(Long userId, Long postId, String content, Long parentId) {
        Post post = requirePublished(postId);
        if (userBlockService.isBlocked(userId, post.getUserId())) throw new BizException(403, "你已拉黑该作者，无法评论");
        if (content == null || content.trim().length() < 1) throw new BizException("评论不能为空");
        boolean sensitive = dfaFilter.containsSensitive(content);
        Map<String, Object> moderation = contentModerationService.checkText(content);
        String moderationStatus = String.valueOf(moderation.getOrDefault("status", "NOT_CONFIGURED"));
        boolean moderationHold = "REVIEW".equals(moderationStatus) || "BLOCK".equals(moderationStatus)
                || "ERROR".equals(moderationStatus);
        boolean hold = sensitive || moderationHold;
        PostComment comment = new PostComment();
        comment.setPostId(postId);
        comment.setUserId(userId);
        comment.setParentId(parentId);
        comment.setContent(content.trim());
        comment.setStatus(hold ? "PENDING" : "PUBLISHED");
        comment.setCreatedAt(LocalDateTime.now());
        commentMapper.insert(comment);
        if (!hold) {
            post.setCommentCount((post.getCommentCount() == null ? 0 : post.getCommentCount()) + 1);
            postMapper.updateById(post);
        }
        if (!post.getUserId().equals(userId)) {
            notificationService.send(post.getUserId(), "COMMENT", "收到新评论", "有人评论了你的动态：" + content.substring(0, Math.min(30, content.length())));
        }
        return Map.of("status", comment.getStatus(), "message", hold ? "评论已转人工审核" : "评论成功");
    }

    @Transactional
    public Map<String, Object> repost(Long userId, Long postId, String comment) {
        Post original = requirePublished(postId);
        if (userBlockService.isBlocked(userId, original.getUserId())) throw new BizException(403, "你已拉黑该作者，无法转发");
        AppUser originalAuthor = userMapper.selectById(original.getUserId());
        Post repost = new Post();
        repost.setUserId(userId);
        repost.setRouteId(original.getRouteId());
        repost.setContent("转发 @" + (originalAuthor == null ? "巷友" : originalAuthor.getNickname())
                + "：" + (comment == null || comment.isBlank() ? original.getContent() : comment));
        repost.setImages(original.getImages());
        repost.setTopic(original.getTopic());
        repost.setStatus("PUBLISHED");
        repost.setLikeCount(0);
        repost.setCommentCount(0);
        repost.setRepostCount(0);
        repost.setCreatedAt(LocalDateTime.now());
        postMapper.insert(repost);
        original.setRepostCount((original.getRepostCount() == null ? 0 : original.getRepostCount()) + 1);
        postMapper.updateById(original);
        notificationService.send(original.getUserId(), "REPOST", "动态被转发", "有人转发了你的动态。");
        return view(repost, userId, true);
    }

    public List<Map<String, Object>> topics() {
        List<Post> posts = postMapper.selectList(new LambdaQueryWrapper<Post>()
                .eq(Post::getStatus, "PUBLISHED").isNotNull(Post::getTopic).ne(Post::getTopic, ""));
        Map<String, Long> counts = posts.stream().filter(p -> p.getTopic() != null && !p.getTopic().isBlank())
                .collect(Collectors.groupingBy(Post::getTopic, Collectors.counting()));
        return counts.entrySet().stream().sorted((a, b) -> Long.compare(b.getValue(), a.getValue()))
                .map(e -> {
                    Map<String, Object> m = new LinkedHashMap<>();
                    m.put("topic", e.getKey());
                    m.put("count", e.getValue());
                    return m;
                }).collect(Collectors.toList());
    }

    public Map<String, Object> view(Post post, Long viewerId, boolean withAuthor) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", post.getId());
        m.put("content", post.getContent());
        m.put("images", readImages(post.getImages()));
        m.put("topic", post.getTopic());
        m.put("status", post.getStatus());
        m.put("auditReason", post.getAuditReason());
        m.put("likeCount", post.getLikeCount());
        m.put("commentCount", post.getCommentCount());
        m.put("repostCount", post.getRepostCount());
        m.put("createdAt", post.getCreatedAt());
        m.put("liked", viewerId != null && likeMapper.selectCount(new LambdaQueryWrapper<PostLike>()
                .eq(PostLike::getPostId, post.getId()).eq(PostLike::getUserId, viewerId)) > 0);
        if (withAuthor) {
            AppUser user = userMapper.selectById(post.getUserId());
            m.put("user", user == null ? null : Map.of("id", user.getId(), "nickname", user.getNickname(),
                    "avatar", user.getAvatar(), "verified", user.getVerified()));
        }
        if (post.getRouteId() != null) {
            Route route = routeMapper.selectById(post.getRouteId());
            if (route != null) m.put("route", Map.of("id", route.getId(), "title", route.getTitle(), "coverUrl", route.getCoverUrl()));
        }
        return m;
    }

    private Post requirePublished(Long id) {
        Post post = postMapper.selectById(id);
        if (post == null || !"PUBLISHED".equals(post.getStatus())) throw new BizException(404, "动态不存在");
        return post;
    }

    private String normalizeTopic(String topic) {
        if (topic == null) return null;
        return topic.replace("#", "").trim();
    }

    private String writeImages(List<String> images) {
        try {
            return objectMapper.writeValueAsString(images);
        } catch (Exception e) {
            return "";
        }
    }

    private List<String> readImages(String images) {
        if (images == null || images.isBlank()) return List.of();
        try {
            return objectMapper.readValue(images, new TypeReference<List<String>>() {});
        } catch (Exception e) {
            return Arrays.stream(images.split(",")).filter(s -> !s.isBlank()).collect(Collectors.toList());
        }
    }

    @SuppressWarnings("unchecked")
    private List<String> stringList(Object value) {
        if (value instanceof List) return ((List<Object>) value).stream().map(String::valueOf).collect(Collectors.toList());
        return List.of();
    }

    private long configInt(String key, long def) {
        SysConfig c = configMapper.selectOne(new LambdaQueryWrapper<SysConfig>().eq(SysConfig::getConfigKey, key));
        try { return c == null ? def : Long.parseLong(c.getConfigValue()); } catch (Exception e) { return def; }
    }

    private String str(Object v) { return v == null ? null : String.valueOf(v); }
    private Long longVal(Object v) { try { return Long.valueOf(String.valueOf(v)); } catch (Exception e) { return null; } }
}
