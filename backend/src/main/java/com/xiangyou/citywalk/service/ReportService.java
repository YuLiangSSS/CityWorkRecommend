package com.xiangyou.citywalk.service;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.xiangyou.citywalk.common.BizException;
import com.xiangyou.citywalk.entity.*;
import com.xiangyou.citywalk.mapper.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Objects;

/**
 * 举报受理 + 自动审核前置分流。
 *
 * 流程：
 *  1. 校验举报对象（USER / POST / ROUTE，兼容旧 TEAM / COMMENT）；
 *  2. 立即调用内容审核（腾讯云数据万象 text + image，本地 DFA 敏感词兜底）重新审一遍目标内容；
 *  3. 自动审核判定 BLOCK（明确违规，如色情）→ 直接自动处置并办结（AUTO_RESOLVED），不进后台人工队列；
 *  4. 其余结论（PASS / REVIEW / ERROR / NOT_CONFIGURED）→ 留 PENDING，进入后台「举报工单」人工复核。
 */
@Service
@RequiredArgsConstructor
public class ReportService {

    private final ReportMapper reportMapper;
    private final PostMapper postMapper;
    private final RouteMapper routeMapper;
    private final RouteSpotMapper routeSpotMapper;
    private final AppUserMapper userMapper;
    private final TeamMapper teamMapper;
    private final PostCommentMapper postCommentMapper;
    private final ContentModerationService contentModerationService;
    private final DfaFilter dfaFilter;
    private final NotificationService notificationService;
    private final AuditLogMapper auditLogMapper;

    private static final List<String> SUPPORTED_TYPES = List.of("POST", "ROUTE", "USER", "TEAM", "COMMENT");

    @Transactional
    public Report create(Long reporterId, Map<String, Object> body) {
        String targetType = str(body.get("targetType"));
        Long targetId = longVal(body.get("targetId"));
        String reason = str(body.get("reason"));
        if (targetType == null || targetId == null || reason == null || reason.isBlank()) {
            throw new BizException("请选择举报对象并填写原因");
        }
        targetType = targetType.trim().toUpperCase();
        if (!SUPPORTED_TYPES.contains(targetType)) {
            throw new BizException("不支持的举报类型");
        }
        if (!targetExists(targetType, targetId)) {
            throw new BizException(404, "举报对象不存在");
        }
        Long targetOwnerId = targetOwnerId(targetType, targetId);
        if (targetOwnerId != null && Objects.equals(targetOwnerId, reporterId)) {
            throw new BizException("不能举报自己");
        }
        long duplicate = reportMapper.selectCount(new LambdaQueryWrapper<Report>()
                .eq(Report::getReporterId, reporterId)
                .eq(Report::getTargetType, targetType)
                .eq(Report::getTargetId, targetId)
                .in(Report::getStatus, "PENDING", "PENDING_REVIEW"));
        if (duplicate > 0) {
            throw new BizException("你已举报过该对象，平台正在处理中");
        }

        Report report = new Report();
        report.setReporterId(reporterId);
        report.setTargetType(targetType);
        report.setTargetId(targetId);
        report.setReason(reason.trim());
        report.setDetail(str(body.get("detail")));
        report.setCreatedAt(LocalDateTime.now());

        AutoReview review = autoReview(targetType, targetId);
        report.setAutoStatus(review.status);
        report.setAutoResult(review.summary);
        report.setAutoAt(LocalDateTime.now());

        if ("BLOCK".equals(review.status)) {
            String actionResult = autoDispose(report, review);
            report.setStatus("AUTO_RESOLVED");
            report.setAction(actionForType(targetType));
            report.setActionResult(actionResult);
            report.setResult("自动审核判定违规，已自动处置：" + actionResult);
            report.setHandledAt(LocalDateTime.now());
            reportMapper.insert(report);
            notifyAutoHandled(report, actionResult);
            audit(0L, "REPORT_AUTO_RESOLVED", "REPORT", report.getId(), "自动审核 BLOCK：" + review.summary);
        } else {
            report.setStatus("PENDING");
            reportMapper.insert(report);
            if (report.getReporterId() != null) {
                notificationService.send(report.getReporterId(), "REPORT", "举报已受理",
                        "你的举报已提交，正在由平台复核。");
            }
        }
        return report;
    }

    public long countByTarget(String targetType, Long targetId) {
        return reportMapper.selectCount(new LambdaQueryWrapper<Report>()
                .eq(Report::getTargetType, targetType).eq(Report::getTargetId, targetId)
                .eq(Report::getStatus, "PENDING"));
    }

    // ---------------------------------------------------------------------
    // 自动审核：对举报对象重新跑一遍「文本 + 图片」审核
    // ---------------------------------------------------------------------

    private AutoReview autoReview(String targetType, Long targetId) {
        StringBuilder text = new StringBuilder();
        List<String> images = new ArrayList<>();

        if ("POST".equals(targetType)) {
            Post post = postMapper.selectById(targetId);
            if (post != null) {
                text.append(nullToEmpty(post.getContent()));
                images.addAll(parseStringList(post.getImages()));
            }
        } else if ("ROUTE".equals(targetType)) {
            Route route = routeMapper.selectById(targetId);
            if (route != null) {
                text.append(nullToEmpty(route.getTitle())).append('\n')
                        .append(nullToEmpty(route.getSubtitle())).append('\n')
                        .append(nullToEmpty(route.getDescription())).append('\n')
                        .append(nullToEmpty(route.getTags()));
                if (route.getCoverUrl() != null && !route.getCoverUrl().isBlank()) images.add(route.getCoverUrl());
                for (RouteSpot spot : routeSpotMapper.selectList(new LambdaQueryWrapper<RouteSpot>()
                        .eq(RouteSpot::getRouteId, targetId))) {
                    text.append('\n').append(nullToEmpty(spot.getName())).append(' ')
                            .append(nullToEmpty(spot.getDescription()));
                    if (spot.getImageUrl() != null && !spot.getImageUrl().isBlank()) images.add(spot.getImageUrl());
                }
            }
        } else if ("USER".equals(targetType)) {
            AppUser user = userMapper.selectById(targetId);
            if (user != null) {
                text.append(nullToEmpty(user.getNickname())).append('\n').append(nullToEmpty(user.getBio())).append('\n')
                        .append(nullToEmpty(user.getCity()));
                if (user.getAvatar() != null && !user.getAvatar().isBlank()) images.add(user.getAvatar());
            }
        } else if ("TEAM".equals(targetType)) {
            Team team = teamMapper.selectById(targetId);
            if (team != null) {
                text.append(nullToEmpty(team.getTitle())).append('\n').append(nullToEmpty(team.getDescription()));
            }
        } else if ("COMMENT".equals(targetType)) {
            PostComment comment = postCommentMapper.selectById(targetId);
            if (comment != null) text.append(nullToEmpty(comment.getContent()));
        }

        List<String> dfaHits = dfaFilter.match(text.toString());
        Map<String, Object> textResult = contentModerationService.checkText(text.toString());
        Map<String, Object> imageResult = contentModerationService.checkImages(images);

        String textStatus = statusOf(textResult);
        String imageStatus = statusOf(imageResult);
        String status;
        if (!dfaHits.isEmpty() || "BLOCK".equals(textStatus) || "BLOCK".equals(imageStatus)) {
            status = "BLOCK";
        } else if ("REVIEW".equals(textStatus) || "REVIEW".equals(imageStatus)) {
            status = "REVIEW";
        } else if ("ERROR".equals(textStatus) || "ERROR".equals(imageStatus)) {
            status = "ERROR";
        } else if ("NOT_CONFIGURED".equals(textStatus) && ("NOT_CONFIGURED".equals(imageStatus) || images.isEmpty())) {
            status = "NOT_CONFIGURED";
        } else {
            status = "PASS";
        }

        StringBuilder summary = new StringBuilder();
        summary.append("文本审核 ").append(textStatus);
        if (textResult.get("label") != null && !String.valueOf(textResult.get("label")).isBlank()) {
            summary.append("（").append(textResult.get("label")).append("）");
        }
        summary.append("；图片审核 ").append(imageStatus);
        if (!dfaHits.isEmpty()) summary.append("；本地敏感词命中：").append(String.join("、", dfaHits));
        if (textResult.get("message") != null && "ERROR".equals(textStatus)) {
            summary.append("；").append(textResult.get("message"));
        }
        return new AutoReview(status, cut(summary.toString(), 500));
    }

    private String statusOf(Map<String, Object> result) {
        Object status = result == null ? null : result.get("status");
        return status == null ? "ERROR" : String.valueOf(status);
    }

    /** 自动审核判定 BLOCK 时直接处置目标：内容下架 / 账号冻结。返回给举报单展示的处置说明。 */
    private String autoDispose(Report report, AutoReview review) {
        String type = report.getTargetType();
        Long id = report.getTargetId();
        if ("POST".equals(type)) {
            Post post = postMapper.selectById(id);
            if (post != null) {
                post.setStatus("OFFLINE");
                post.setAuditReason("举报自动审核：检测到违规内容（" + cut(review.summary, 220) + "）");
                postMapper.updateById(post);
            }
            return "已下架动态 #" + id;
        }
        if ("ROUTE".equals(type)) {
            Route route = routeMapper.selectById(id);
            if (route != null) {
                route.setStatus("OFFLINE");
                route.setUpdatedAt(LocalDateTime.now());
                routeMapper.updateById(route);
            }
            return "已下架路线 #" + id;
        }
        if ("USER".equals(type)) {
            AppUser user = userMapper.selectById(id);
            if (user != null) {
                user.setStatus("FROZEN");
                user.setUpdatedAt(LocalDateTime.now());
                userMapper.updateById(user);
            }
            return "已冻结用户 #" + id;
        }
        if ("TEAM".equals(type)) {
            Team team = teamMapper.selectById(id);
            if (team != null) {
                team.setStatus("DISSOLVED");
                team.setUpdatedAt(LocalDateTime.now());
                teamMapper.updateById(team);
            }
            return "已解散队伍 #" + id;
        }
        if ("COMMENT".equals(type)) {
            PostComment comment = postCommentMapper.selectById(id);
            if (comment != null) {
                comment.setStatus("REJECTED");
                postCommentMapper.updateById(comment);
            }
            return "已下架评论 #" + id;
        }
        return "已自动处置";
    }

    private String actionForType(String targetType) {
        if ("USER".equals(targetType)) return "USER_FROZEN";
        if ("TEAM".equals(targetType)) return "TEAM_DISSOLVED";
        if ("COMMENT".equals(targetType)) return "COMMENT_OFFLINE";
        return "CONTENT_OFFLINE";
    }

    private void notifyAutoHandled(Report report, String actionResult) {
        if (report.getReporterId() != null) {
            notificationService.send(report.getReporterId(), "REPORT", "举报处理结果",
                    "你的举报经自动审核确认违规，已处理：" + actionResult);
        }
        Long owner = targetOwnerId(report.getTargetType(), report.getTargetId());
        if (owner != null && !Objects.equals(owner, report.getReporterId())) {
            notificationService.send(owner, "AUDIT", "平台处置通知",
                    "你发布的内容被举报并经自动审核确认违规，已处理：" + actionResult);
        }
    }

    private void audit(Long adminId, String action, String targetType, Long targetId, String detail) {
        AuditLog log = new AuditLog();
        log.setAdminId(adminId);
        log.setAction(action);
        log.setTargetType(targetType);
        log.setTargetId(targetId);
        log.setDetail(detail);
        log.setCreatedAt(LocalDateTime.now());
        auditLogMapper.insert(log);
    }

    // ---------------------------------------------------------------------
    // 目标解析与工具
    // ---------------------------------------------------------------------

    private boolean targetExists(String targetType, Long id) {
        switch (targetType) {
            case "POST": return postMapper.selectById(id) != null;
            case "ROUTE": return routeMapper.selectById(id) != null;
            case "USER": return userMapper.selectById(id) != null;
            case "TEAM": return teamMapper.selectById(id) != null;
            case "COMMENT": return postCommentMapper.selectById(id) != null;
            default: return false;
        }
    }

    private Long targetOwnerId(String targetType, Long id) {
        if ("USER".equals(targetType)) return id;
        if ("POST".equals(targetType)) {
            Post p = postMapper.selectById(id);
            return p == null ? null : p.getUserId();
        }
        if ("TEAM".equals(targetType)) {
            Team t = teamMapper.selectById(id);
            return t == null ? null : t.getLeaderId();
        }
        if ("COMMENT".equals(targetType)) {
            PostComment c = postCommentMapper.selectById(id);
            return c == null ? null : c.getUserId();
        }
        if ("ROUTE".equals(targetType)) {
            Route r = routeMapper.selectById(id);
            return r == null ? null : r.getCreatorId();
        }
        return null;
    }

    private List<String> parseStringList(String value) {
        List<String> result = new ArrayList<>();
        if (value == null || value.isBlank()) return result;
        String trimmed = value.trim();
        if (trimmed.startsWith("[")) {
            for (String part : trimmed.replace("[", "").replace("]", "").split(",")) {
                String clean = part.trim().replace("\"", "");
                if (!clean.isBlank()) result.add(clean);
            }
        } else {
            for (String part : trimmed.split(",")) if (!part.isBlank()) result.add(part.trim());
        }
        return result;
    }

    private String cut(String s, int max) {
        if (s == null) return "";
        return s.length() <= max ? s : s.substring(0, max);
    }

    private String nullToEmpty(String s) { return s == null ? "" : s; }
    private String str(Object v) { return v == null ? null : String.valueOf(v); }
    private Long longVal(Object v) { try { return Long.valueOf(String.valueOf(v)); } catch (Exception e) { return null; } }

    private static class AutoReview {
        private final String status;
        private final String summary;

        private AutoReview(String status, String summary) {
            this.status = status;
            this.summary = summary;
        }
    }
}
