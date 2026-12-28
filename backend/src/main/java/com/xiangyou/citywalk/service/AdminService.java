package com.xiangyou.citywalk.service;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.xiangyou.citywalk.common.BizException;
import com.xiangyou.citywalk.common.PageResult;
import com.xiangyou.citywalk.entity.*;
import com.xiangyou.citywalk.mapper.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class AdminService {

    private final AppUserMapper userMapper;
    private final RouteMapper routeMapper;
    private final RouteSpotMapper spotMapper;
    private final TeamMapper teamMapper;
    private final TeamMemberMapper memberMapper;
    private final CheckinMapper checkinMapper;
    private final PostMapper postMapper;
    private final PostCommentMapper commentMapper;
    private final ReportMapper reportMapper;
    private final MerchantMapper merchantMapper;
    private final CouponTemplateMapper couponMapper;
    private final UserCouponMapper userCouponMapper;
    private final SettlementMapper settlementMapper;
    private final SysConfigMapper configMapper;
    private final AuditLogMapper auditLogMapper;
    private final UserRouteBehaviorMapper behaviorMapper;
    private final NotificationService notificationService;
    private final WechatSubscribeService wechatSubscribeService;
    private final CreditService creditService;

    public Map<String, Object> summary() {
        long users = userMapper.selectCount(null);
        long routes = routeMapper.selectCount(new LambdaQueryWrapper<Route>().eq(Route::getStatus, "PUBLISHED"));
        long teams = teamMapper.selectCount(null);
        long finished = teamMapper.selectCount(new LambdaQueryWrapper<Team>().eq(Team::getStatus, "FINISHED"));
        long checkins = checkinMapper.selectCount(new LambdaQueryWrapper<Checkin>().eq(Checkin::getStatus, "SUCCESS"));
        long posts = postMapper.selectCount(new LambdaQueryWrapper<Post>().eq(Post::getStatus, "PUBLISHED"));
        long dau = userMapper.selectCount(new LambdaQueryWrapper<AppUser>()
                .ge(AppUser::getLastLoginAt, LocalDate.now().atStartOfDay()));
        List<CouponTemplate> coupons = couponMapper.selectList(null);
        long claimed = coupons.stream().mapToLong(c -> c.getClaimed() == null ? 0 : c.getClaimed()).sum();
        long used = coupons.stream().mapToLong(c -> c.getUsedCount() == null ? 0 : c.getUsedCount()).sum();
        List<Route> allRoutes = routeMapper.selectList(null);
        long views = allRoutes.stream().mapToLong(r -> r.getViewCount() == null ? 0 : r.getViewCount()).sum();
        long favorites = allRoutes.stream().mapToLong(r -> r.getFavoriteCount() == null ? 0 : r.getFavoriteCount()).sum();
        double teamRate = teams == 0 ? 0 : finished * 100.0 / teams;
        double couponRate = claimed == 0 ? 0 : used * 100.0 / claimed;
        double ctr = views == 0 ? 0 : favorites * 100.0 / views;
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("totalUsers", users);
        map.put("dau", dau);
        map.put("totalRoutes", routes);
        map.put("totalTeams", teams);
        map.put("totalCheckins", checkins);
        map.put("totalPosts", posts);
        map.put("teamRate", round1(teamRate));
        map.put("couponRate", round1(couponRate));
        map.put("recommendCtr", round1(ctr));
        map.put("couponUsed", used);
        map.put("couponClaimed", claimed);
        map.put("settlementAmount", round2(used * 45.0));
        return map;
    }

    public Map<String, Object> trend(int days) {
        int n = Math.min(Math.max(days, 7), 30);
        LocalDate start = LocalDate.now().minusDays(n - 1L);
        List<String> labels = new ArrayList<>();
        List<Long> userSeries = new ArrayList<>();
        List<Long> checkinSeries = new ArrayList<>();
        List<Long> postSeries = new ArrayList<>();
        List<Long> teamSeries = new ArrayList<>();
        for (int i = 0; i < n; i++) {
            LocalDate day = start.plusDays(i);
            labels.add(day.format(DateTimeFormatter.ofPattern("MM-dd")));
            LocalDateTime from = day.atStartOfDay();
            LocalDateTime to = day.plusDays(1).atStartOfDay();
            userSeries.add((long) behaviorMapper.selectList(new LambdaQueryWrapper<UserRouteBehavior>()
                            .ge(UserRouteBehavior::getCreatedAt, from).lt(UserRouteBehavior::getCreatedAt, to))
                    .stream().map(UserRouteBehavior::getUserId).distinct().count());
            checkinSeries.add(checkinMapper.selectCount(new LambdaQueryWrapper<Checkin>()
                    .ge(Checkin::getCreatedAt, from).lt(Checkin::getCreatedAt, to)));
            postSeries.add(postMapper.selectCount(new LambdaQueryWrapper<Post>()
                    .ge(Post::getCreatedAt, from).lt(Post::getCreatedAt, to)));
            teamSeries.add(teamMapper.selectCount(new LambdaQueryWrapper<Team>()
                    .ge(Team::getCreatedAt, from).lt(Team::getCreatedAt, to)));
        }
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("labels", labels);
        map.put("users", userSeries);
        map.put("checkins", checkinSeries);
        map.put("posts", postSeries);
        map.put("teams", teamSeries);
        return map;
    }

    public List<Map<String, Object>> heatmap() {
        List<Checkin> checkins = checkinMapper.selectList(new LambdaQueryWrapper<Checkin>()
                .eq(Checkin::getStatus, "SUCCESS"));
        Map<Long, Long> counts = checkins.stream()
                .collect(Collectors.groupingBy(Checkin::getSpotId, Collectors.counting()));
        List<RouteSpot> spots = spotMapper.selectList(null);
        List<Map<String, Object>> result = new ArrayList<>();
        for (RouteSpot spot : spots) {
            Route route = routeMapper.selectById(spot.getRouteId());
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("spotId", spot.getId());
            m.put("name", spot.getName());
            m.put("route", route == null ? null : route.getTitle());
            m.put("lat", spot.getLat());
            m.put("lng", spot.getLng());
            m.put("count", counts.getOrDefault(spot.getId(), 0L));
            m.put("visited", counts.getOrDefault(spot.getId(), 0L) > 0);
            result.add(m);
        }
        result.sort((a, b) -> Long.compare((long) b.get("count"), (long) a.get("count")));
        return result;
    }

    public Map<String, Object> funnel() {
        long views = behaviorMapper.selectCount(new LambdaQueryWrapper<UserRouteBehavior>().eq(UserRouteBehavior::getType, "VIEW"));
        long favorites = behaviorMapper.selectCount(new LambdaQueryWrapper<UserRouteBehavior>().eq(UserRouteBehavior::getType, "FAVORITE"));
        long applications = memberMapper.selectCount(new LambdaQueryWrapper<TeamMember>().ne(TeamMember::getRole, "LEADER"));
        long checkins = checkinMapper.selectCount(new LambdaQueryWrapper<Checkin>().eq(Checkin::getStatus, "SUCCESS"));
        List<Map<String, Object>> stages = List.of(
                stage("浏览路线", views), stage("收藏路线", favorites),
                stage("申请组队", applications), stage("完成打卡", checkins)
        );
        return Map.of("stages", stages);
    }

    public Map<String, Object> recommendDashboard() {
        long views = behaviorMapper.selectCount(new LambdaQueryWrapper<UserRouteBehavior>().eq(UserRouteBehavior::getType, "VIEW"));
        long favorites = behaviorMapper.selectCount(new LambdaQueryWrapper<UserRouteBehavior>().eq(UserRouteBehavior::getType, "FAVORITE"));
        long checkins = behaviorMapper.selectCount(new LambdaQueryWrapper<UserRouteBehavior>().eq(UserRouteBehavior::getType, "CHECKIN"));
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("views", views);
        map.put("favorites", favorites);
        map.put("checkins", checkins);
        map.put("clickRate", round1(views == 0 ? 0 : favorites * 100.0 / views));
        map.put("conversionRate", round1(favorites == 0 ? 0 : checkins * 100.0 / favorites));
        map.put("algorithm", "UserCF + ItemCF + 兴趣标签 + LBS 距离衰减");
        return map;
    }

    public PageResult<Map<String, Object>> users(String keyword, String role, String status, int page, int size) {
        LambdaQueryWrapper<AppUser> q = new LambdaQueryWrapper<AppUser>().orderByDesc(AppUser::getCreatedAt);
        if (keyword != null && !keyword.isBlank()) {
            q.and(w -> w.like(AppUser::getNickname, keyword).or().like(AppUser::getPhone, keyword));
        }
        if (role != null && !role.isBlank()) q.eq(AppUser::getRole, role);
        if (status != null && !status.isBlank()) q.eq(AppUser::getStatus, status);
        Page<AppUser> p = userMapper.selectPage(new Page<>(page, size), q);
        List<Map<String, Object>> records = p.getRecords().stream().map(this::userView).collect(Collectors.toList());
        return PageResult.of(records, p.getTotal(), page, size);
    }

    @Transactional
    public void setUserStatus(Long adminId, Long userId, String status) {
        AppUser user = requireUser(userId);
        if (!List.of("ACTIVE", "BANNED", "FROZEN", "MUTED").contains(status)) throw new BizException("状态值不正确");
        user.setStatus(status);
        user.setUpdatedAt(LocalDateTime.now());
        userMapper.updateById(user);
        audit(adminId, "USER_" + status, "USER", userId, "用户状态变更为 " + status);
    }

    @Transactional
    public void adjustCredit(Long adminId, Long userId, int delta, String reason) {
        if (delta == 0) throw new BizException("调整分值不能为 0");
        creditService.adjust(userId, delta, reason == null ? "管理员信用干预" : reason);
        audit(adminId, "CREDIT_ADJUST", "USER", userId, "信用分 " + delta + "：" + reason);
        notificationService.send(userId, "CREDIT", "信用分调整",
                "管理员对你的信用分进行了调整（" + (delta > 0 ? "+" : "") + delta + "）：" + reason);
    }

    public PageResult<Map<String, Object>> routes(String keyword, String status, Boolean official, int page, int size) {
        LambdaQueryWrapper<Route> q = new LambdaQueryWrapper<Route>().orderByDesc(Route::getUpdatedAt);
        if (keyword != null && !keyword.isBlank()) q.like(Route::getTitle, keyword);
        if (status != null && !status.isBlank()) q.eq(Route::getStatus, status);
        if (official != null) q.eq(Route::getOfficial, official);
        Page<Route> p = routeMapper.selectPage(new Page<>(page, size), q);
        return PageResult.of(p.getRecords().stream().map(this::routeAdminView).collect(Collectors.toList()),
                p.getTotal(), page, size);
    }

    @Transactional
    public Map<String, Object> saveRoute(Long adminId, Long id, Map<String, Object> body) {
        Route route = id == null ? new Route() : routeMapper.selectById(id);
        if (route == null) throw new BizException(404, "路线不存在");
        if (id == null) {
            route.setViewCount(0);
            route.setFavoriteCount(0);
            route.setCheckinCount(0);
            route.setHotScore(0.0);
            route.setCreatorId(adminId);
            route.setOfficial(true);
            route.setCreatedAt(LocalDateTime.now());
        }
        route.setTitle(str(body.get("title"), id == null ? "未命名路线" : route.getTitle()));
        route.setSubtitle(str(body.get("subtitle"), route.getSubtitle()));
        route.setCoverUrl(str(body.get("coverUrl"), route.getCoverUrl()));
        route.setCity(str(body.get("city"), route.getCity() == null ? "杭州" : route.getCity()));
        route.setDescription(str(body.get("description"), route.getDescription()));
        route.setDurationMin(intVal(body.get("durationMin"), route.getDurationMin() == null ? 90 : route.getDurationMin()));
        route.setDistanceKm(decimalVal(body.get("distanceKm"), route.getDistanceKm() == null ? BigDecimal.valueOf(3) : route.getDistanceKm()));
        route.setDifficulty(str(body.get("difficulty"), route.getDifficulty() == null ? "轻松" : route.getDifficulty()));
        route.setCalories(intVal(body.get("calories"), route.getCalories() == null ? 200 : route.getCalories()));
        route.setTags(tags(body.get("tags"), route.getTags()));
        route.setStatus(str(body.get("status"), route.getStatus() == null ? "PUBLISHED" : route.getStatus()));
        route.setUpdatedAt(LocalDateTime.now());
        if (id == null) routeMapper.insert(route); else routeMapper.updateById(route);

        if (body.containsKey("spots")) {
            spotMapper.delete(new LambdaQueryWrapper<RouteSpot>().eq(RouteSpot::getRouteId, route.getId()));
            Object spotsObj = body.get("spots");
            if (spotsObj instanceof List) {
                int seq = 1;
                for (Object item : (List<?>) spotsObj) {
                    if (!(item instanceof Map)) continue;
                    Map<?, ?> s = (Map<?, ?>) item;
                    RouteSpot spot = new RouteSpot();
                    spot.setRouteId(route.getId());
                    spot.setSeqNo(intVal(s.get("seqNo"), seq));
                    spot.setName(str(s.get("name"), "途经点 " + seq));
                    spot.setAddress(str(s.get("address"), ""));
                    spot.setLat(doubleVal(s.get("lat"), 30.25));
                    spot.setLng(doubleVal(s.get("lng"), 120.15));
                    spot.setDescription(str(s.get("description"), ""));
                    spot.setImageUrl(str(s.get("imageUrl"), ""));
                    spotMapper.insert(spot);
                    seq++;
                }
            }
        }
        audit(adminId, id == null ? "ROUTE_CREATE" : "ROUTE_UPDATE", "ROUTE", route.getId(), route.getTitle());
        return routeAdminView(route);
    }

    @Transactional
    public void setRouteStatus(Long adminId, Long id, String status) {
        Route route = routeMapper.selectById(id);
        if (route == null) throw new BizException(404, "路线不存在");
        if (!List.of("PUBLISHED", "DRAFT", "OFFLINE").contains(status)) throw new BizException("状态值不正确");
        route.setStatus(status);
        route.setUpdatedAt(LocalDateTime.now());
        routeMapper.updateById(route);
        audit(adminId, "ROUTE_STATUS", "ROUTE", id, status);
    }

    @Transactional
    public Map<String, Object> reviewCustomRoute(Long adminId, Long id, boolean approve, String reason) {
        Route route = routeMapper.selectById(id);
        if (route == null) throw new BizException(404, "路线不存在");
        if (Boolean.TRUE.equals(route.getOfficial())) throw new BizException("官方路线不走自定义路线审核");
        if (!"PENDING".equals(route.getStatus())) throw new BizException("该自定义路线不在待审核状态");
        if (approve) {
            route.setStatus("PUBLISHED");
            route.setAuditReason(reason == null || reason.isBlank() ? "管理员复核通过" : reason);
        } else {
            route.setStatus("REJECTED");
            route.setAuditReason(reason == null || reason.isBlank() ? "管理员复核不通过" : reason);
        }
        route.setUpdatedAt(LocalDateTime.now());
        routeMapper.updateById(route);
        audit(adminId, "ROUTE_CUSTOM_REVIEW", "ROUTE", id, (approve ? "通过：" : "驳回：") + route.getAuditReason());
        if (route.getCreatorId() != null) {
            notificationService.send(route.getCreatorId(), "AUDIT", "自定义路线审核结果",
                    "你的自定义路线「" + route.getTitle() + "」" + (approve ? "已通过审核，正式上线。" : "未通过审核：" + route.getAuditReason() + "，次数已返还。"));
        }
        return routeAdminView(route);
    }

    public PageResult<Map<String, Object>> posts(String status, int page, int size) {
        LambdaQueryWrapper<Post> q = new LambdaQueryWrapper<Post>().orderByDesc(Post::getCreatedAt);
        if (status != null && !status.isBlank()) q.eq(Post::getStatus, status);
        Page<Post> p = postMapper.selectPage(new Page<>(page, size), q);
        return PageResult.of(p.getRecords().stream().map(this::postAdminView).collect(Collectors.toList()),
                p.getTotal(), page, size);
    }

    @Transactional
    public void auditPost(Long adminId, Long postId, String status, String reason) {
        Post post = postMapper.selectById(postId);
        if (post == null) throw new BizException(404, "动态不存在");
        if (!List.of("PUBLISHED", "REJECTED", "OFFLINE", "PENDING").contains(status)) {
            throw new BizException("审核状态不正确");
        }
        String previousStatus = post.getStatus();
        post.setStatus(status);
        post.setAuditReason(reason);
        postMapper.updateById(post);
        audit(adminId, "POST_AUDIT", "POST", postId, status + "：" + reason);
        if ("REJECTED".equals(status) || "OFFLINE".equals(status)) {
            notificationService.send(post.getUserId(), "AUDIT", "动态审核结果",
                    "你的动态未通过审核：" + (reason == null ? "内容不符合社区规范" : reason));
            wechatSubscribeService.notifyAudit(post, post.getUserId(), false, reason);
        } else if ("PUBLISHED".equals(status) && "PENDING".equals(previousStatus)) {
            notificationService.send(post.getUserId(), "AUDIT", "动态审核通过", "你的动态已通过审核。");
            wechatSubscribeService.notifyAudit(post, post.getUserId(), true, "内容符合社区规范");
        }
    }

    public PageResult<Map<String, Object>> reports(String status, int page, int size) {
        LambdaQueryWrapper<Report> q = new LambdaQueryWrapper<Report>().orderByDesc(Report::getCreatedAt);
        if (status != null && !status.isBlank()) q.eq(Report::getStatus, status);
        Page<Report> p = reportMapper.selectPage(new Page<>(page, size), q);
        return PageResult.of(p.getRecords().stream().map(this::reportView).collect(Collectors.toList()),
                p.getTotal(), page, size);
    }

    @Transactional
    public void handleReport(Long adminId, Long reportId, String result, Integer creditDelta, String status) {
        handleReport(adminId, reportId, result, creditDelta, status, null);
    }

    @Transactional
    public void handleReport(Long adminId, Long reportId, String result, Integer creditDelta, String status, String action) {
        Report report = reportMapper.selectById(reportId);
        if (report == null) throw new BizException(404, "举报工单不存在");
        if ("AUTO_RESOLVED".equals(report.getStatus())) {
            throw new BizException("该举报已由自动审核办结，无需人工复核");
        }
        String nextStatus = status == null ? "RESOLVED" : ("HANDLED".equals(status) ? "RESOLVED" : status);
        if (!List.of("RESOLVED", "CLOSED").contains(nextStatus)) throw new BizException("举报状态不正确");
        report.setResult(result);
        report.setStatus(nextStatus);
        report.setHandledBy(adminId);
        report.setHandledAt(LocalDateTime.now());
        report.setAction(resolveReportAction(action, result));
        report.setActionResult(applyReportAction(adminId, report));
        reportMapper.updateById(report);
        Long targetUserId = targetUser(report);
        if (creditDelta != null && creditDelta != 0 && targetUserId != null) {
            creditService.adjust(targetUserId, creditDelta, "举报核实：" + report.getReason());
        }
        notificationService.send(report.getReporterId(), "REPORT", "举报处理结果",
                "你的举报已处理：" + (result == null ? "感谢反馈" : result));
        audit(adminId, "REPORT_HANDLE", "REPORT", reportId, result + "；处置：" + report.getActionResult());
    }

    private String resolveReportAction(String action, String result) {
        if (action != null && !action.isBlank()) {
            String value = action.trim().toUpperCase();
            if ("FREEZE_USER".equals(value)) return "USER_FROZEN";
            if ("BAN_USER".equals(value)) return "USER_BANNED";
            if ("TAKEDOWN".equals(value) || "OFFLINE_CONTENT".equals(value)) return "CONTENT_OFFLINE";
            return value;
        }
        if (result == null) return "NONE";
        if (result.contains("封禁")) return "USER_BANNED";
        if (result.contains("冻结")) return "USER_FROZEN";
        if (result.contains("下架") || result.contains("删除")) return "CONTENT_OFFLINE";
        if (result.contains("警告")) return "WARNING";
        return "NONE";
    }

    private String applyReportAction(Long adminId, Report report) {
        String action = report.getAction();
        Long targetUserId = targetUser(report);
        if ("CONTENT_OFFLINE".equals(action)) {
            if ("POST".equals(report.getTargetType())) {
                Post post = postMapper.selectById(report.getTargetId());
                if (post != null) {
                    post.setStatus("OFFLINE");
                    post.setAuditReason("举报人工复核：内容违规，已下架");
                    postMapper.updateById(post);
                }
                return "已下架动态 #" + report.getTargetId();
            }
            if ("ROUTE".equals(report.getTargetType())) {
                Route route = routeMapper.selectById(report.getTargetId());
                if (route != null) {
                    route.setStatus("OFFLINE");
                    route.setUpdatedAt(LocalDateTime.now());
                    routeMapper.updateById(route);
                }
                return "已下架路线 #" + report.getTargetId();
            }
            if ("TEAM".equals(report.getTargetType())) {
                interveneTeam(adminId, report.getTargetId(), "DISSOLVE", "举报复核：违规队伍");
                return "已解散队伍 #" + report.getTargetId();
            }
            if ("COMMENT".equals(report.getTargetType())) {
                PostComment comment = commentMapper.selectById(report.getTargetId());
                if (comment != null) {
                    comment.setStatus("REJECTED");
                    commentMapper.updateById(comment);
                }
                return "已下架评论 #" + report.getTargetId();
            }
            throw new BizException("该举报对象不支持内容下架");
        }
        if ("USER_FROZEN".equals(action) || "USER_BANNED".equals(action)) {
            if (targetUserId == null) throw new BizException("找不到被举报用户");
            AppUser user = userMapper.selectById(targetUserId);
            if (user == null) throw new BizException(404, "用户不存在");
            user.setStatus("USER_BANNED".equals(action) ? "BANNED" : "FROZEN");
            user.setUpdatedAt(LocalDateTime.now());
            userMapper.updateById(user);
            notificationService.send(targetUserId, "AUDIT", "账号处置通知",
                    "USER_BANNED".equals(action) ? "你的账号因举报复核确认违规已被封禁。" : "你的账号因举报复核确认违规已被冻结。");
            audit(adminId, "REPORT_" + action, "USER", targetUserId, "举报 #" + report.getId());
            return "USER_BANNED".equals(action) ? "已封禁账号 #" + targetUserId : "已冻结账号 #" + targetUserId;
        }
        if ("WARNING".equals(action)) {
            if (targetUserId != null) {
                notificationService.send(targetUserId, "AUDIT", "平台警告", "你因被举报收到平台警告，请遵守社区规范。");
            }
            return "已警告相关用户";
        }
        return "无需处置";
    }

    public List<Map<String, Object>> teams(String status) {
        LambdaQueryWrapper<Team> q = new LambdaQueryWrapper<Team>().orderByDesc(Team::getCreatedAt);
        if (status != null && !status.isBlank()) q.eq(Team::getStatus, status);
        return teamMapper.selectList(q).stream().map(team -> {
            Route route = routeMapper.selectById(team.getRouteId());
            AppUser leader = userMapper.selectById(team.getLeaderId());
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("id", team.getId());
            m.put("title", team.getTitle());
            m.put("status", team.getStatus());
            m.put("city", team.getCity());
            m.put("startTime", team.getStartTime());
            m.put("currentMembers", team.getCurrentMembers());
            m.put("maxMembers", team.getMaxMembers());
            m.put("routeTitle", route == null ? null : route.getTitle());
            m.put("leaderName", leader == null ? null : leader.getNickname());
            m.put("createdAt", team.getCreatedAt());
            return m;
        }).collect(Collectors.toList());
    }

    @Transactional
    public void interveneTeam(Long adminId, Long teamId, String action, String reason) {
        Team team = teamMapper.selectById(teamId);
        if (team == null) throw new BizException(404, "队伍不存在");
        if ("DISSOLVE".equals(action)) {
            List<TeamMember> members = memberMapper.selectList(new LambdaQueryWrapper<TeamMember>()
                    .eq(TeamMember::getTeamId, teamId).eq(TeamMember::getStatus, "APPROVED"));
            for (TeamMember m : members) {
                creditService.release(m.getUserId(), m.getDepositFrozen() == null ? 0 : m.getDepositFrozen(),
                        "管理员干预解散，契约金退还");
                m.setStatus("LEFT");
                memberMapper.updateById(m);
                notificationService.send(m.getUserId(), "TEAM", "队伍已被平台解散",
                        "「" + team.getTitle() + "」因异常已被平台解散，契约金已退还。" + (reason == null ? "" : reason));
            }
            team.setStatus("DISSOLVED");
            team.setCurrentMembers(0);
            team.setUpdatedAt(LocalDateTime.now());
            teamMapper.updateById(team);
        } else {
            notificationService.send(team.getLeaderId(), "TEAM", "平台提醒",
                    "你的队伍「" + team.getTitle() + "」收到平台提醒：" + (reason == null ? "请规范组队行为" : reason));
        }
        audit(adminId, "TEAM_INTERVENE", "TEAM", teamId, action + "：" + reason);
    }

    public PageResult<Map<String, Object>> merchants(String keyword, int page, int size) {
        LambdaQueryWrapper<Merchant> q = new LambdaQueryWrapper<Merchant>().orderByDesc(Merchant::getCreatedAt);
        if (keyword != null && !keyword.isBlank()) q.and(w -> w.like(Merchant::getName, keyword).or().like(Merchant::getCategory, keyword));
        Page<Merchant> p = merchantMapper.selectPage(new Page<>(page, size), q);
        return PageResult.of(p.getRecords().stream().map(this::merchantView).collect(Collectors.toList()),
                p.getTotal(), page, size);
    }

    @Transactional
    public Map<String, Object> saveMerchant(Long adminId, Long id, Map<String, Object> body) {
        Merchant merchant = id == null ? new Merchant() : merchantMapper.selectById(id);
        if (merchant == null) throw new BizException(404, "商家不存在");
        if (id == null) merchant.setCreatedAt(LocalDateTime.now());
        merchant.setName(str(body.get("name"), merchant.getName()));
        merchant.setCategory(str(body.get("category"), merchant.getCategory()));
        merchant.setContact(str(body.get("contact"), merchant.getContact()));
        merchant.setPhone(str(body.get("phone"), merchant.getPhone()));
        merchant.setAddress(str(body.get("address"), merchant.getAddress()));
        merchant.setLat(doubleVal(body.get("lat"), merchant.getLat()));
        merchant.setLng(doubleVal(body.get("lng"), merchant.getLng()));
        merchant.setDescription(str(body.get("description"), merchant.getDescription()));
        merchant.setStatus(str(body.get("status"), merchant.getStatus() == null ? "ACTIVE" : merchant.getStatus()));
        if (id == null) merchantMapper.insert(merchant); else merchantMapper.updateById(merchant);
        audit(adminId, id == null ? "MERCHANT_CREATE" : "MERCHANT_UPDATE", "MERCHANT", merchant.getId(), merchant.getName());
        return merchantView(merchant);
    }

    public PageResult<Map<String, Object>> coupons(Long merchantId, int page, int size) {
        LambdaQueryWrapper<CouponTemplate> q = new LambdaQueryWrapper<CouponTemplate>().orderByDesc(CouponTemplate::getCreatedAt);
        if (merchantId != null) q.eq(CouponTemplate::getMerchantId, merchantId);
        Page<CouponTemplate> p = couponMapper.selectPage(new Page<>(page, size), q);
        return PageResult.of(p.getRecords().stream().map(this::couponView).collect(Collectors.toList()),
                p.getTotal(), page, size);
    }

    @Transactional
    public Map<String, Object> saveCoupon(Long adminId, Long id, Map<String, Object> body) {
        CouponTemplate coupon = id == null ? new CouponTemplate() : couponMapper.selectById(id);
        if (coupon == null) throw new BizException(404, "优惠券不存在");
        if (id == null) {
            coupon.setClaimed(0);
            coupon.setUsedCount(0);
            coupon.setCreatedAt(LocalDateTime.now());
        }
        coupon.setMerchantId(longVal(body.get("merchantId"), coupon.getMerchantId()));
        coupon.setTitle(str(body.get("title"), coupon.getTitle()));
        coupon.setDiscountDesc(str(body.get("discountDesc"), coupon.getDiscountDesc()));
        coupon.setTotal(intVal(body.get("total"), coupon.getTotal() == null ? 100 : coupon.getTotal()));
        coupon.setExpireAt(timeVal(body.get("expireAt"), coupon.getExpireAt()));
        String rate = str(body.get("commissionRate"), null);
        if (rate != null) coupon.setCommissionRate(new BigDecimal(rate));
        coupon.setStatus(str(body.get("status"), coupon.getStatus() == null ? "ACTIVE" : coupon.getStatus()));
        if (body.containsKey("jumpAppId")) coupon.setJumpAppId(str(body.get("jumpAppId"), ""));
        if (body.containsKey("jumpPath")) coupon.setJumpPath(str(body.get("jumpPath"), ""));
        if (body.containsKey("claimRadiusM")) coupon.setClaimRadiusM(intVal(body.get("claimRadiusM"), coupon.getClaimRadiusM() == null ? 1000 : coupon.getClaimRadiusM()));
        if (id == null) couponMapper.insert(coupon); else couponMapper.updateById(coupon);
        audit(adminId, id == null ? "COUPON_CREATE" : "COUPON_UPDATE", "COUPON", coupon.getId(), coupon.getTitle());
        return couponView(coupon);
    }

    public PageResult<Map<String, Object>> settlements(Long merchantId, String status, int page, int size) {
        LambdaQueryWrapper<Settlement> q = new LambdaQueryWrapper<Settlement>().orderByDesc(Settlement::getCreatedAt);
        if (merchantId != null) q.eq(Settlement::getMerchantId, merchantId);
        if (status != null && !status.isBlank()) q.eq(Settlement::getStatus, status);
        Page<Settlement> p = settlementMapper.selectPage(new Page<>(page, size), q);
        return PageResult.of(p.getRecords().stream().map(this::settlementView).collect(Collectors.toList()),
                p.getTotal(), page, size);
    }

    @Transactional
    public Map<String, Object> generateSettlement(Long adminId, Long merchantId, String start, String end) {
        Merchant merchant = merchantMapper.selectById(merchantId);
        if (merchant == null) throw new BizException(404, "商家不存在");
        List<CouponTemplate> coupons = couponMapper.selectList(new LambdaQueryWrapper<CouponTemplate>()
                .eq(CouponTemplate::getMerchantId, merchantId));
        int used = coupons.stream().mapToInt(c -> c.getUsedCount() == null ? 0 : c.getUsedCount()).sum();
        BigDecimal total = BigDecimal.valueOf(used * 45L);
        BigDecimal commission = coupons.stream()
                .map(c -> BigDecimal.valueOf(c.getUsedCount() == null ? 0 : c.getUsedCount() * 45L)
                        .multiply(c.getCommissionRate() == null ? BigDecimal.ZERO : c.getCommissionRate()))
                .reduce(BigDecimal.ZERO, BigDecimal::add).setScale(2, RoundingMode.HALF_UP);
        Settlement s = new Settlement();
        s.setMerchantId(merchantId);
        s.setPeriodStart(timeVal(start, LocalDate.now().withDayOfMonth(1).atStartOfDay()));
        s.setPeriodEnd(timeVal(end, LocalDateTime.now()));
        s.setOrderCount(used);
        s.setTotalAmount(total.setScale(2, RoundingMode.HALF_UP));
        s.setCommissionAmount(commission);
        s.setStatus("PENDING");
        s.setCreatedAt(LocalDateTime.now());
        settlementMapper.insert(s);
        audit(adminId, "SETTLEMENT_GENERATE", "SETTLEMENT", s.getId(), "商家 " + merchant.getName());
        return settlementView(s);
    }

    @Transactional
    public void paySettlement(Long adminId, Long id) {
        Settlement s = settlementMapper.selectById(id);
        if (s == null) throw new BizException(404, "结算单不存在");
        s.setStatus("PAID");
        s.setPaidAt(LocalDateTime.now());
        settlementMapper.updateById(s);
        audit(adminId, "SETTLEMENT_PAY", "SETTLEMENT", id, "标记已结算");
    }

    public Map<String, String> configs() {
        Map<String, String> map = new LinkedHashMap<>();
        for (SysConfig c : configMapper.selectList(null)) map.put(c.getConfigKey(), c.getConfigValue());
        return map;
    }

    @Transactional
    public Map<String, String> saveConfigs(Long adminId, Map<String, Object> body) {
        for (Map.Entry<String, Object> entry : body.entrySet()) {
            SysConfig config = configMapper.selectOne(new LambdaQueryWrapper<SysConfig>()
                    .eq(SysConfig::getConfigKey, entry.getKey()));
            if (config == null) {
                config = new SysConfig();
                config.setConfigKey(entry.getKey());
                config.setDescription("管理后台配置");
                config.setUpdatedAt(LocalDateTime.now());
                config.setConfigValue(String.valueOf(entry.getValue()));
                configMapper.insert(config);
            } else {
                config.setConfigValue(String.valueOf(entry.getValue()));
                config.setUpdatedAt(LocalDateTime.now());
                configMapper.updateById(config);
            }
        }
        audit(adminId, "CONFIG_UPDATE", "CONFIG", null, body.toString());
        return configs();
    }

    public PageResult<AuditLog> auditLogs(int page, int size) {
        return PageResult.of(auditLogMapper.selectPage(new Page<>(page, size),
                new LambdaQueryWrapper<AuditLog>().orderByDesc(AuditLog::getCreatedAt)));
    }

    private void audit(Long adminId, String action, String type, Long targetId, String detail) {
        AuditLog log = new AuditLog();
        log.setAdminId(adminId);
        log.setAction(action);
        log.setTargetType(type);
        log.setTargetId(targetId);
        log.setDetail(detail);
        log.setCreatedAt(LocalDateTime.now());
        auditLogMapper.insert(log);
    }

    private AppUser requireUser(Long id) {
        AppUser user = userMapper.selectById(id);
        if (user == null) throw new BizException(404, "用户不存在");
        return user;
    }

    private Map<String, Object> userView(AppUser u) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", u.getId());
        m.put("nickname", u.getNickname());
        m.put("avatar", u.getAvatar());
        m.put("phone", u.getPhone());
        m.put("role", u.getRole());
        m.put("creditScore", u.getCreditScore());
        m.put("creditFrozen", u.getCreditFrozen());
        m.put("verified", u.getVerified());
        m.put("vipLevel", u.getVipLevel());
        m.put("city", u.getCity());
        m.put("status", u.getStatus());
        m.put("createdAt", u.getCreatedAt());
        m.put("lastLoginAt", u.getLastLoginAt());
        return m;
    }

    private Map<String, Object> routeAdminView(Route route) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", route.getId());
        m.put("title", route.getTitle());
        m.put("subtitle", route.getSubtitle());
        m.put("coverUrl", route.getCoverUrl());
        m.put("city", route.getCity());
        m.put("description", route.getDescription());
        m.put("durationMin", route.getDurationMin());
        m.put("distanceKm", route.getDistanceKm());
        m.put("difficulty", route.getDifficulty());
        m.put("calories", route.getCalories());
        m.put("tags", route.getTags() == null ? List.of() : Arrays.stream(route.getTags().split(",")).filter(s -> !s.isBlank()).collect(Collectors.toList()));
        m.put("status", route.getStatus());
        m.put("auditReason", route.getAuditReason());
        m.put("official", route.getOfficial());
        m.put("creatorId", route.getCreatorId());
        AppUser creator = route.getCreatorId() == null ? null : userMapper.selectById(route.getCreatorId());
        m.put("creatorName", creator == null ? null : creator.getNickname());
        m.put("createdAt", route.getCreatedAt());
        m.put("viewCount", route.getViewCount());
        m.put("favoriteCount", route.getFavoriteCount());
        m.put("checkinCount", route.getCheckinCount());
        m.put("updatedAt", route.getUpdatedAt());
        m.put("spots", spotMapper.selectList(new LambdaQueryWrapper<RouteSpot>()
                .eq(RouteSpot::getRouteId, route.getId()).orderByAsc(RouteSpot::getSeqNo)));
        return m;
    }

    private Map<String, Object> postAdminView(Post post) {
        AppUser user = userMapper.selectById(post.getUserId());
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", post.getId());
        m.put("content", post.getContent());
        m.put("images", post.getImages() == null ? List.of() : Arrays.stream(post.getImages().replace("[", "").replace("]", "").replace("\"", "").split(",")).filter(s -> !s.isBlank()).collect(Collectors.toList()));
        m.put("topic", post.getTopic());
        m.put("status", post.getStatus());
        m.put("auditReason", post.getAuditReason());
        m.put("autoReviewed", post.getAuditReason() != null && post.getAuditReason().contains("自动内容审核"));
        m.put("likeCount", post.getLikeCount());
        m.put("commentCount", post.getCommentCount());
        m.put("createdAt", post.getCreatedAt());
        m.put("user", user == null ? null : Map.of("id", user.getId(), "nickname", user.getNickname(), "avatar", user.getAvatar()));
        return m;
    }

    private Map<String, Object> reportView(Report report) {
        AppUser reporter = userMapper.selectById(report.getReporterId());
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", report.getId());
        m.put("targetType", report.getTargetType());
        m.put("targetId", report.getTargetId());
        m.put("reason", report.getReason());
        m.put("detail", report.getDetail());
        m.put("status", report.getStatus());
        m.put("result", report.getResult());
        m.put("autoStatus", report.getAutoStatus());
        m.put("autoResult", report.getAutoResult());
        m.put("autoAt", report.getAutoAt());
        m.put("action", report.getAction());
        m.put("actionResult", report.getActionResult());
        m.put("targetName", reportTargetName(report));
        m.put("targetStatus", reportTargetStatus(report));
        m.put("createdAt", report.getCreatedAt());
        m.put("handledAt", report.getHandledAt());
        m.put("reporter", reporter == null ? null : Map.of("id", reporter.getId(), "nickname", reporter.getNickname()));
        return m;
    }

    private String reportTargetName(Report report) {
        if ("POST".equals(report.getTargetType())) {
            Post p = postMapper.selectById(report.getTargetId());
            if (p != null && p.getContent() != null) {
                String text = p.getContent().replace("\n", " ").trim();
                return "「" + (text.length() > 24 ? text.substring(0, 24) + "…" : text) + "」";
            }
        }
        if ("ROUTE".equals(report.getTargetType())) {
            Route r = routeMapper.selectById(report.getTargetId());
            if (r != null) return r.getTitle();
        }
        if ("USER".equals(report.getTargetType())) {
            AppUser u = userMapper.selectById(report.getTargetId());
            if (u != null) return u.getNickname();
        }
        if ("TEAM".equals(report.getTargetType())) {
            Team t = teamMapper.selectById(report.getTargetId());
            if (t != null) return t.getTitle();
        }
        if ("COMMENT".equals(report.getTargetType())) {
            PostComment c = commentMapper.selectById(report.getTargetId());
            if (c != null && c.getContent() != null) return "评论：" + c.getContent();
        }
        return report.getTargetType() + " #" + report.getTargetId();
    }

    private String reportTargetStatus(Report report) {
        if ("POST".equals(report.getTargetType())) {
            Post p = postMapper.selectById(report.getTargetId());
            return p == null ? "DELETED" : p.getStatus();
        }
        if ("ROUTE".equals(report.getTargetType())) {
            Route r = routeMapper.selectById(report.getTargetId());
            return r == null ? "DELETED" : r.getStatus();
        }
        if ("USER".equals(report.getTargetType())) {
            AppUser u = userMapper.selectById(report.getTargetId());
            return u == null ? "DELETED" : u.getStatus();
        }
        return null;
    }

    private Long targetUser(Report report) {
        if ("USER".equals(report.getTargetType())) return report.getTargetId();
        if ("POST".equals(report.getTargetType())) {
            Post p = postMapper.selectById(report.getTargetId());
            return p == null ? null : p.getUserId();
        }
        if ("TEAM".equals(report.getTargetType())) {
            Team t = teamMapper.selectById(report.getTargetId());
            return t == null ? null : t.getLeaderId();
        }
        if ("ROUTE".equals(report.getTargetType())) {
            Route r = routeMapper.selectById(report.getTargetId());
            return r == null ? null : r.getCreatorId();
        }
        if ("COMMENT".equals(report.getTargetType())) {
            PostComment c = commentMapper.selectById(report.getTargetId());
            return c == null ? null : c.getUserId();
        }
        return null;
    }

    private Map<String, Object> merchantView(Merchant m) {
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("id", m.getId());
        map.put("name", m.getName());
        map.put("category", m.getCategory());
        map.put("contact", m.getContact());
        map.put("phone", m.getPhone());
        map.put("address", m.getAddress());
        map.put("lat", m.getLat());
        map.put("lng", m.getLng());
        map.put("description", m.getDescription());
        map.put("status", m.getStatus());
        map.put("createdAt", m.getCreatedAt());
        return map;
    }

    private Map<String, Object> couponView(CouponTemplate c) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", c.getId());
        m.put("merchantId", c.getMerchantId());
        Merchant merchant = merchantMapper.selectById(c.getMerchantId());
        m.put("merchantName", merchant == null ? null : merchant.getName());
        m.put("title", c.getTitle());
        m.put("discountDesc", c.getDiscountDesc());
        m.put("total", c.getTotal());
        m.put("claimed", c.getClaimed());
        m.put("usedCount", c.getUsedCount());
        m.put("expireAt", c.getExpireAt());
        m.put("commissionRate", c.getCommissionRate());
        m.put("status", c.getStatus());
        m.put("jumpAppId", c.getJumpAppId());
        m.put("jumpPath", c.getJumpPath());
        m.put("claimRadiusM", c.getClaimRadiusM());
        m.put("createdAt", c.getCreatedAt());
        return m;
    }

    private Map<String, Object> settlementView(Settlement s) {
        Merchant merchant = merchantMapper.selectById(s.getMerchantId());
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", s.getId());
        m.put("merchantId", s.getMerchantId());
        m.put("merchantName", merchant == null ? null : merchant.getName());
        m.put("periodStart", s.getPeriodStart());
        m.put("periodEnd", s.getPeriodEnd());
        m.put("orderCount", s.getOrderCount());
        m.put("totalAmount", s.getTotalAmount());
        m.put("commissionAmount", s.getCommissionAmount());
        m.put("status", s.getStatus());
        m.put("createdAt", s.getCreatedAt());
        m.put("paidAt", s.getPaidAt());
        return m;
    }

    private Map<String, Object> stage(String name, long value) {
        return Map.of("name", name, "value", value);
    }

    private double round1(double v) { return Math.round(v * 10.0) / 10.0; }
    private double round2(double v) { return Math.round(v * 100.0) / 100.0; }
    private String str(Object v, String def) { return v == null || String.valueOf(v).isBlank() ? def : String.valueOf(v); }
    private Long longVal(Object v, Long def) { try { return Long.valueOf(String.valueOf(v)); } catch (Exception e) { return def; } }
    private Integer intVal(Object v, int def) { try { return Integer.valueOf(String.valueOf(v)); } catch (Exception e) { return def; } }
    private Double doubleVal(Object v, Double def) { try { return Double.valueOf(String.valueOf(v)); } catch (Exception e) { return def; } }
    private BigDecimal decimalVal(Object v, BigDecimal def) { try { return new BigDecimal(String.valueOf(v)); } catch (Exception e) { return def; } }
    private String tags(Object v, String def) {
        if (v instanceof List) return ((List<?>) v).stream().map(String::valueOf).collect(Collectors.joining(","));
        return str(v, def);
    }
    private LocalDateTime timeVal(Object v, LocalDateTime def) {
        if (v == null) return def;
        String value = String.valueOf(v);
        try { return LocalDateTime.parse(value, DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss")); }
        catch (Exception e) {
            try { return LocalDateTime.parse(value); }
            catch (Exception ex) {
                try { return LocalDate.parse(value).atStartOfDay(); }
                catch (Exception ignored) { return def; }
            }
        }
    }
}
