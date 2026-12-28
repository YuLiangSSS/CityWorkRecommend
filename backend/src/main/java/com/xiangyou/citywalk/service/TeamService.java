package com.xiangyou.citywalk.service;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.xiangyou.citywalk.common.BizException;
import com.xiangyou.citywalk.common.PageResult;
import com.xiangyou.citywalk.entity.*;
import com.xiangyou.citywalk.mapper.*;
import lombok.RequiredArgsConstructor;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class TeamService {

    private final TeamMapper teamMapper;
    private final TeamMemberMapper memberMapper;
    private final TeamReviewMapper reviewMapper;
    private final ChatMessageMapper chatMessageMapper;
    private final RouteMapper routeMapper;
    private final RouteSpotMapper spotMapper;
    private final AppUserMapper userMapper;
    private final CreditService creditService;
    private final NotificationService notificationService;
    private final WechatSubscribeService wechatSubscribeService;
    private final RedisSupport redisSupport;

    private static final DateTimeFormatter DATE_TIME = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss");

    public PageResult<Map<String, Object>> list(String status, Long routeId, String city, int page, int size) {
        LambdaQueryWrapper<Team> q = new LambdaQueryWrapper<Team>()
                .ne(Team::getStatus, "DISSOLVED").orderByAsc(Team::getStartTime);
        if (status != null && !status.isBlank()) q.eq(Team::getStatus, status);
        if (routeId != null) q.eq(Team::getRouteId, routeId);
        if (city != null && !city.isBlank()) q.eq(Team::getCity, city);
        Page<Team> p = teamMapper.selectPage(new Page<>(page, size), q);
        return PageResult.of(p.getRecords().stream().map(this::card).collect(Collectors.toList()),
                p.getTotal(), page, size);
    }

    public PageResult<Map<String, Object>> mine(Long userId, int page, int size) {
        List<TeamMember> memberships = memberMapper.selectList(new LambdaQueryWrapper<TeamMember>()
                .eq(TeamMember::getUserId, userId));
        List<Long> ids = new ArrayList<>(memberships.stream()
                .filter(m -> !"REJECTED".equals(m.getStatus()))
                .map(TeamMember::getTeamId).collect(Collectors.toList()));
        // 自己创建过的队伍也要算「我的队伍」：即使历史数据里少了 LEADER 成员行，也按 leaderId 兜底。
        for (Team led : teamMapper.selectList(new LambdaQueryWrapper<Team>().eq(Team::getLeaderId, userId))) {
            if (!ids.contains(led.getId())) ids.add(led.getId());
        }
        if (ids.isEmpty()) return PageResult.of(List.of(), 0, page, size);
        Page<Team> p = teamMapper.selectPage(new Page<>(page, size), new LambdaQueryWrapper<Team>()
                .in(Team::getId, ids).orderByDesc(Team::getStartTime));
        final Long uid = userId;
        List<Map<String, Object>> records = p.getRecords().stream().map(team -> {
            Map<String, Object> m = card(team);
            TeamMember me = memberships.stream().filter(x -> Objects.equals(x.getTeamId(), team.getId())).findFirst().orElse(null);
            m.put("isLeader", Objects.equals(team.getLeaderId(), uid));
            m.put("myStatus", me == null ? null : me.getStatus());
            m.put("myRole", Objects.equals(team.getLeaderId(), uid) ? "LEADER" : "MEMBER");
            return m;
        }).collect(Collectors.toList());
        return PageResult.of(records, p.getTotal(), page, size);
    }

    @Transactional
    public Map<String, Object> create(Long userId, Map<String, Object> body) {
        AppUser leader = userMapper.selectById(userId);
        if (leader == null) throw new BizException(404, "用户不存在");
        if (leader.getCreditScore() == null || leader.getCreditScore() < 80) {
            throw new BizException("信用分低于 80，暂不能发起组队");
        }
        long active = teamMapper.selectCount(new LambdaQueryWrapper<Team>()
                .eq(Team::getLeaderId, userId).in(Team::getStatus, "RECRUITING", "FULL", "ONGOING"));
        boolean vip = leader.getVipLevel() != null && leader.getVipLevel() > 0;
        if (!vip && active >= 3) {
            throw new BizException("普通用户最多同时发起 3 支队伍，开通 VIP 可无限发起");
        }
        Long routeId = longVal(body.get("routeId"));
        Route route = routeMapper.selectById(routeId);
        if (route == null) throw new BizException("路线不存在");
        Team team = new Team();
        team.setRouteId(routeId);
        team.setLeaderId(userId);
        team.setTitle(str(body.get("title"), route.getTitle()));
        team.setCity(str(body.get("city"), route.getCity()));
        team.setMeetingPoint(str(body.get("meetingPoint"), "路线起点"));
        RouteSpot firstSpot = spotMapper.selectOne(new LambdaQueryWrapper<RouteSpot>()
                .eq(RouteSpot::getRouteId, routeId).orderByAsc(RouteSpot::getSeqNo).last("limit 1"));
        team.setMeetingLat(doubleVal(body.get("meetingLat"), firstSpot == null ? null : firstSpot.getLat()));
        team.setMeetingLng(doubleVal(body.get("meetingLng"), firstSpot == null ? null : firstSpot.getLng()));
        team.setStartTime(parseTime(str(body.get("startTime"), null)));
        if (team.getStartTime() == null || team.getStartTime().isBefore(LocalDateTime.now().minusMinutes(1))) {
            throw new BizException("请选择未来的出发时间");
        }
        int max = intVal(body.get("maxMembers"), 6);
        if (max < 2 || max > 12) throw new BizException("队伍人数需在 2–12 人之间");
        team.setMaxMembers(max);
        team.setCurrentMembers(1);
        team.setStatus(max == 1 ? "FULL" : "RECRUITING");
        team.setDepositCredit(10);
        team.setDescription(str(body.get("description"), ""));
        team.setReminderSent(false);
        team.setCreatedAt(LocalDateTime.now());
        team.setUpdatedAt(LocalDateTime.now());
        teamMapper.insert(team);

        creditService.freeze(userId, 10, "发起组队「" + team.getTitle() + "」冻结契约金");
        TeamMember leaderMember = new TeamMember();
        leaderMember.setTeamId(team.getId());
        leaderMember.setUserId(userId);
        leaderMember.setRole("LEADER");
        leaderMember.setStatus("APPROVED");
        leaderMember.setDepositFrozen(10);
        leaderMember.setJoinedAt(LocalDateTime.now());
        leaderMember.setReviewedAt(LocalDateTime.now());
        memberMapper.insert(leaderMember);
        return detail(team.getId(), userId);
    }

    @Transactional
    public Map<String, Object> join(Long userId, Long teamId, String message) {
        Team team = requireTeam(teamId);
        if (!List.of("RECRUITING", "FULL").contains(team.getStatus())) {
            throw new BizException("当前队伍不在招募中");
        }
        if (team.getCurrentMembers() >= team.getMaxMembers()) {
            throw new BizException("队伍已满员");
        }
        AppUser user = userMapper.selectById(userId);
        if (user == null) throw new BizException(404, "用户不存在");
        if (team.getLeaderId().equals(userId)) throw new BizException("你是队长");
        TeamMember existing = member(teamId, userId);
        if (existing != null) {
            if ("APPROVED".equals(existing.getStatus())) throw new BizException("你已在队伍中");
            if ("PENDING".equals(existing.getStatus())) throw new BizException("申请正在等待审批");
            existing.setStatus("PENDING");
            existing.setMessage(message);
            existing.setJoinedAt(LocalDateTime.now());
            existing.setReviewedAt(null);
            memberMapper.updateById(existing);
        } else {
            TeamMember m = new TeamMember();
            m.setTeamId(teamId);
            m.setUserId(userId);
            m.setRole("MEMBER");
            m.setStatus("PENDING");
            m.setMessage(message);
            m.setDepositFrozen(0);
            m.setJoinedAt(LocalDateTime.now());
            memberMapper.insert(m);
        }
        notificationService.send(team.getLeaderId(), "TEAM", "新的入队申请",
                user.getNickname() + " 申请加入「" + team.getTitle() + "」");
        return detail(teamId, userId);
    }

    @Transactional
    public Map<String, Object> approve(Long operatorId, Long teamId, Long memberId, boolean approve, String reason) {
        Team team = requireTeam(teamId);
        if (!team.getLeaderId().equals(operatorId)) throw new BizException(403, "只有队长可以审批");
        TeamMember m = memberMapper.selectById(memberId);
        if (m == null || !m.getTeamId().equals(teamId) || !"PENDING".equals(m.getStatus())) {
            throw new BizException("申请记录不存在或已处理");
        }
        if (approve) {
            String lock = "team:join:" + teamId;
            if (!redisSupport.tryLock(lock, Duration.ofSeconds(5))) {
                throw new BizException("队伍正在处理其他申请，请稍后");
            }
            try {
                team = requireTeam(teamId);
                if (team.getCurrentMembers() >= team.getMaxMembers()) {
                    throw new BizException("队伍已满员");
                }
                creditService.freeze(m.getUserId(), team.getDepositCredit(), "加入「" + team.getTitle() + "」冻结契约金");
                m.setStatus("APPROVED");
                m.setDepositFrozen(team.getDepositCredit());
                m.setReviewedAt(LocalDateTime.now());
                memberMapper.updateById(m);
                team.setCurrentMembers(team.getCurrentMembers() + 1);
                if (team.getCurrentMembers() >= team.getMaxMembers()) team.setStatus("FULL");
                team.setUpdatedAt(LocalDateTime.now());
                teamMapper.updateById(team);
                notificationService.send(m.getUserId(), "TEAM", "入队申请已通过",
                        "你已加入「" + team.getTitle() + "」，出发时间 " + team.getStartTime().format(DATE_TIME));
                wechatSubscribeService.notifyTeamApproval(team, m.getUserId(), true);
            } finally {
                redisSupport.unlock(lock);
            }
        } else {
            m.setStatus("REJECTED");
            m.setReviewedAt(LocalDateTime.now());
            memberMapper.updateById(m);
            notificationService.send(m.getUserId(), "TEAM", "入队申请未通过",
                    "「" + team.getTitle() + "」队长拒绝了申请" + (reason == null ? "" : "：" + reason));
            wechatSubscribeService.notifyTeamApproval(team, m.getUserId(), false);
        }
        return detail(teamId, operatorId);
    }

    @Transactional
    public Map<String, Object> leave(Long userId, Long teamId) {
        Team team = requireTeam(teamId);
        if (team.getLeaderId().equals(userId)) {
            throw new BizException("队长请使用解散队伍");
        }
        TeamMember m = member(teamId, userId);
        if (m == null || !"APPROVED".equals(m.getStatus())) throw new BizException("你不在该队伍中");
        boolean late = team.getStartTime().isBefore(LocalDateTime.now().plusHours(24));
        int deduct = late ? 5 : 0;
        creditService.settleFrozen(userId, m.getDepositFrozen() == null ? 0 : m.getDepositFrozen(), deduct,
                late ? "出发前 24 小时内退队，扣 5 分" : "主动退队，契约金解冻");
        m.setStatus("LEFT");
        memberMapper.updateById(m);
        team.setCurrentMembers(Math.max(0, team.getCurrentMembers() - 1));
        if ("FULL".equals(team.getStatus())) team.setStatus("RECRUITING");
        team.setUpdatedAt(LocalDateTime.now());
        teamMapper.updateById(team);
        notificationService.send(team.getLeaderId(), "TEAM", "队员退出",
                "一名队员退出了「" + team.getTitle() + "」");
        return detail(teamId, userId);
    }

    @Transactional
    public Map<String, Object> dissolve(Long userId, Long teamId, String reason) {
        Team team = requireTeam(teamId);
        if (!team.getLeaderId().equals(userId)) throw new BizException(403, "只有队长可以解散");
        if (List.of("FINISHED", "DISSOLVED").contains(team.getStatus())) {
            throw new BizException("队伍已结束");
        }
        List<TeamMember> members = memberMapper.selectList(new LambdaQueryWrapper<TeamMember>()
                .eq(TeamMember::getTeamId, teamId).eq(TeamMember::getStatus, "APPROVED"));
        for (TeamMember m : members) {
            creditService.release(m.getUserId(), m.getDepositFrozen() == null ? 0 : m.getDepositFrozen(),
                    "队伍解散，契约金全额退还");
            if (!m.getUserId().equals(userId)) {
                notificationService.send(m.getUserId(), "TEAM", "队伍已解散",
                        "「" + team.getTitle() + "」已由队长解散" + (reason == null ? "" : "：" + reason));
            }
            m.setStatus("LEFT");
            memberMapper.updateById(m);
        }
        team.setStatus("DISSOLVED");
        team.setCurrentMembers(0);
        team.setUpdatedAt(LocalDateTime.now());
        teamMapper.updateById(team);
        return detail(teamId, userId);
    }

    @Transactional
    public Map<String, Object> start(Long userId, Long teamId) {
        Team team = requireTeam(teamId);
        if (!team.getLeaderId().equals(userId)) throw new BizException(403, "只有队长可以开始行程");
        if (!List.of("RECRUITING", "FULL").contains(team.getStatus())) throw new BizException("队伍当前不能开始");
        team.setStatus("ONGOING");
        team.setUpdatedAt(LocalDateTime.now());
        teamMapper.updateById(team);
        approvedMembers(teamId).forEach(m -> notificationService.send(m.getUserId(), "TEAM", "队伍出发",
                "「" + team.getTitle() + "」已开始行程，注意安全，玩的开心！"));
        return detail(teamId, userId);
    }

    @Transactional
    public Map<String, Object> finish(Long userId, Long teamId) {
        Team team = requireTeam(teamId);
        if (!team.getLeaderId().equals(userId)) throw new BizException(403, "只有队长可以结束行程");
        if (!"ONGOING".equals(team.getStatus())) throw new BizException("只有进行中的队伍可以结束");
        finishInternal(team, false);
        return detail(teamId, userId);
    }

    @Transactional
    public void finishInternal(Team team, boolean auto) {
        List<TeamMember> members = approvedMembers(team.getId());
        for (TeamMember m : members) {
            creditService.release(m.getUserId(), m.getDepositFrozen() == null ? 0 : m.getDepositFrozen(),
                    "行程结束，契约金解冻");
            creditService.adjust(m.getUserId(), 1, "完成「" + team.getTitle() + "」履约加分");
            notificationService.send(m.getUserId(), "TEAM", "行程已结束",
                    "「" + team.getTitle() + "」已结束，契约金已解冻，信用分 +1，别忘了给队友点评。");
        }
        team.setStatus("FINISHED");
        team.setUpdatedAt(LocalDateTime.now());
        teamMapper.updateById(team);
    }

    @Transactional
    public Map<String, Object> review(Long userId, Long teamId, Long targetUserId, int rating, String content) {
        if (rating < 1 || rating > 5) throw new BizException("评分需在 1–5 星之间");
        Team team = requireTeam(teamId);
        if (!"FINISHED".equals(team.getStatus())) throw new BizException("行程结束后才可以互评");
        if (member(teamId, userId) == null || member(teamId, targetUserId) == null) {
            throw new BizException("只能评价同队队友");
        }
        if (userId.equals(targetUserId)) throw new BizException("不能评价自己");
        TeamReview existing = reviewMapper.selectOne(new LambdaQueryWrapper<TeamReview>()
                .eq(TeamReview::getTeamId, teamId).eq(TeamReview::getReviewerId, userId)
                .eq(TeamReview::getTargetUserId, targetUserId));
        if (existing != null) throw new BizException("你已经评价过这位队友");
        TeamReview review = new TeamReview();
        review.setTeamId(teamId);
        review.setReviewerId(userId);
        review.setTargetUserId(targetUserId);
        review.setRating(rating);
        review.setContent(content);
        review.setCreatedAt(LocalDateTime.now());
        reviewMapper.insert(review);
        notificationService.send(targetUserId, "TEAM", "收到队友评价", "你在「" + team.getTitle() + "」收到 " + rating + " 星评价。");
        return detail(teamId, userId);
    }

    public List<Map<String, Object>> reviews(Long teamId) {
        List<TeamReview> reviews = reviewMapper.selectList(new LambdaQueryWrapper<TeamReview>()
                .eq(TeamReview::getTeamId, teamId).orderByDesc(TeamReview::getCreatedAt));
        return reviews.stream().map(r -> {
            AppUser reviewer = userMapper.selectById(r.getReviewerId());
            AppUser target = userMapper.selectById(r.getTargetUserId());
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("id", r.getId());
            m.put("rating", r.getRating());
            m.put("content", r.getContent());
            m.put("createdAt", r.getCreatedAt());
            m.put("reviewer", reviewer == null ? null : Map.of("id", reviewer.getId(), "nickname", reviewer.getNickname(), "avatar", reviewer.getAvatar()));
            m.put("target", target == null ? null : Map.of("id", target.getId(), "nickname", target.getNickname(), "avatar", target.getAvatar()));
            return m;
        }).collect(Collectors.toList());
    }

    public Map<String, Object> detail(Long teamId, Long viewerId) {
        Team team = requireTeam(teamId);
        Route route = routeMapper.selectById(team.getRouteId());
        AppUser leader = userMapper.selectById(team.getLeaderId());
        List<TeamMember> members = memberMapper.selectList(new LambdaQueryWrapper<TeamMember>()
                .eq(TeamMember::getTeamId, teamId).in(TeamMember::getStatus, "APPROVED", "PENDING")
                .orderByAsc(TeamMember::getJoinedAt));
        List<Map<String, Object>> memberViews = members.stream().map(m -> memberView(m)).collect(Collectors.toList());
        TeamMember me = member(teamId, viewerId);
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("id", team.getId());
        map.put("title", team.getTitle());
        map.put("status", team.getStatus());
        map.put("city", team.getCity());
        map.put("meetingPoint", team.getMeetingPoint());
        map.put("meetingLat", team.getMeetingLat());
        map.put("meetingLng", team.getMeetingLng());
        map.put("startTime", team.getStartTime());
        map.put("maxMembers", team.getMaxMembers());
        map.put("currentMembers", team.getCurrentMembers());
        map.put("remaining", Math.max(0, team.getMaxMembers() - team.getCurrentMembers()));
        map.put("depositCredit", team.getDepositCredit());
        map.put("description", team.getDescription());
        map.put("createdAt", team.getCreatedAt());
        map.put("route", route == null ? null : Map.of(
                "id", route.getId(), "title", route.getTitle(), "coverUrl", route.getCoverUrl(),
                "distanceKm", route.getDistanceKm(), "durationMin", route.getDurationMin(),
                "difficulty", route.getDifficulty()));
        map.put("leader", leader == null ? null : Map.of(
                "id", leader.getId(), "nickname", leader.getNickname(), "avatar", leader.getAvatar(),
                "creditScore", leader.getCreditScore(), "verified", leader.getVerified()));
        map.put("members", memberViews);
        map.put("isLeader", team.getLeaderId().equals(viewerId));
        map.put("myStatus", me == null ? null : me.getStatus());
        map.put("canJoin", me == null && List.of("RECRUITING", "FULL").contains(team.getStatus()));
        List<Map<String, Object>> applications = team.getLeaderId().equals(viewerId)
                ? members.stream().filter(m -> "PENDING".equals(m.getStatus())).map(this::memberView).collect(Collectors.toList())
                : List.of();
        map.put("applications", applications);
        return map;
    }

    public List<ChatMessage> messages(Long teamId, Long userId, Long before, int size) {
        requireMember(teamId, userId);
        LambdaQueryWrapper<ChatMessage> q = new LambdaQueryWrapper<ChatMessage>()
                .eq(ChatMessage::getTeamId, teamId).orderByDesc(ChatMessage::getId).last("limit " + Math.min(Math.max(size, 1), 100));
        if (before != null && before > 0) q.lt(ChatMessage::getId, before);
        List<ChatMessage> list = chatMessageMapper.selectList(q);
        Collections.reverse(list);
        return list;
    }

    @Transactional
    public ChatMessage sendMessage(Long teamId, Long userId, String type, String content) {
        return sendMessage(teamId, userId, type, content, null);
    }

    @Transactional
    public ChatMessage sendMessage(Long teamId, Long userId, String type, String content, Integer durationMs) {
        requireMember(teamId, userId);
        if (content == null || content.isBlank()) throw new BizException("消息不能为空");
        AppUser user = userMapper.selectById(userId);
        ChatMessage msg = new ChatMessage();
        msg.setTeamId(teamId);
        msg.setSenderId(userId);
        msg.setSenderName(user == null ? "队员" : user.getNickname());
        msg.setType(type == null ? "TEXT" : type);
        msg.setContent(content.trim());
        msg.setDurationMs(durationMs == null ? 0 : Math.max(0, Math.min(durationMs, 60000)));
        msg.setCreatedAt(LocalDateTime.now());
        chatMessageMapper.insert(msg);
        return msg;
    }

    public void requireMember(Long teamId, Long userId) {
        TeamMember member = member(teamId, userId);
        if (member == null || !"APPROVED".equals(member.getStatus())) {
            throw new BizException(403, "只有队伍成员可以查看群聊");
        }
    }

    public TeamMember member(Long teamId, Long userId) {
        return memberMapper.selectOne(new LambdaQueryWrapper<TeamMember>()
                .eq(TeamMember::getTeamId, teamId).eq(TeamMember::getUserId, userId));
    }

    public Team requireTeam(Long id) {
        Team team = teamMapper.selectById(id);
        if (team == null) throw new BizException(404, "队伍不存在");
        return team;
    }

    public List<TeamMember> approvedMembers(Long teamId) {
        return memberMapper.selectList(new LambdaQueryWrapper<TeamMember>()
                .eq(TeamMember::getTeamId, teamId).eq(TeamMember::getStatus, "APPROVED"));
    }

    private Map<String, Object> card(Team team) {
        Route route = routeMapper.selectById(team.getRouteId());
        AppUser leader = userMapper.selectById(team.getLeaderId());
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", team.getId());
        m.put("title", team.getTitle());
        m.put("status", team.getStatus());
        m.put("city", team.getCity());
        m.put("startTime", team.getStartTime());
        m.put("meetingPoint", team.getMeetingPoint());
        m.put("maxMembers", team.getMaxMembers());
        m.put("currentMembers", team.getCurrentMembers());
        m.put("remaining", Math.max(0, team.getMaxMembers() - team.getCurrentMembers()));
        m.put("routeId", team.getRouteId());
        m.put("routeTitle", route == null ? null : route.getTitle());
        m.put("coverUrl", route == null ? null : route.getCoverUrl());
        m.put("leader", leader == null ? null : Map.of("id", leader.getId(), "nickname", leader.getNickname(),
                "avatar", leader.getAvatar(), "creditScore", leader.getCreditScore()));
        List<TeamMember> members = memberMapper.selectList(new LambdaQueryWrapper<TeamMember>()
                .eq(TeamMember::getTeamId, team.getId()).eq(TeamMember::getStatus, "APPROVED")
                .orderByAsc(TeamMember::getJoinedAt).last("limit 4"));
        List<Map<String, Object>> avatars = new ArrayList<>();
        for (TeamMember member : members) {
            AppUser u = userMapper.selectById(member.getUserId());
            if (u != null) avatars.add(Map.of("id", u.getId(), "nickname", u.getNickname(), "avatar", u.getAvatar()));
        }
        m.put("members", avatars);
        return m;
    }

    private Map<String, Object> memberView(TeamMember member) {
        AppUser user = userMapper.selectById(member.getUserId());
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("memberId", member.getId());
        m.put("userId", member.getUserId());
        m.put("role", member.getRole());
        m.put("status", member.getStatus());
        m.put("message", member.getMessage());
        m.put("joinedAt", member.getJoinedAt());
        if (user != null) {
            m.put("nickname", user.getNickname());
            m.put("avatar", user.getAvatar());
            m.put("creditScore", user.getCreditScore());
            m.put("verified", user.getVerified());
        }
        return m;
    }

    @Scheduled(cron = "0 * * * * ?")
    @Transactional
    public void tick() {
        LocalDateTime now = LocalDateTime.now();
        List<Team> teams = teamMapper.selectList(new LambdaQueryWrapper<Team>()
                .in(Team::getStatus, "RECRUITING", "FULL", "ONGOING"));
        for (Team team : teams) {
            try {
                // 1-4 号是固定演示种子队伍：保留招募中/进行中/已结束三态，永不参与自动流转（否则隔天又会被全部判为已结束）。
                if (team.getId() != null && team.getId() <= 4) {
                    continue;
                }
                // 演示种子中的历史日期不参与自动流转；否则服务一启动，全部“招募中/进行中”队伍会在第一次定时扫描后变成“已结束”。
                if (team.getStartTime() == null || team.getStartTime().isBefore(now.minusDays(30))) {
                    continue;
                }
                if (List.of("RECRUITING", "FULL").contains(team.getStatus())
                        && team.getStartTime().isBefore(now.plusHours(2))
                        && !Boolean.TRUE.equals(team.getReminderSent())) {
                    for (TeamMember m : approvedMembers(team.getId())) {
                        notificationService.send(m.getUserId(), "REMIND", "行程即将开始",
                                "「" + team.getTitle() + "」将在 " + team.getStartTime().format(DATE_TIME) + " 出发，请提前规划路线。");
                        wechatSubscribeService.notifyTripRemind(team, m.getUserId());
                    }
                    team.setReminderSent(true);
                    teamMapper.updateById(team);
                }
                if (List.of("RECRUITING", "FULL").contains(team.getStatus())
                        && team.getStartTime().isBefore(now.minusMinutes(5))) {
                    team.setStatus("ONGOING");
                    team.setUpdatedAt(now);
                    teamMapper.updateById(team);
                    approvedMembers(team.getId()).forEach(m -> notificationService.send(m.getUserId(), "TEAM",
                            "队伍已自动开始", "「" + team.getTitle() + "」已到出发时间。"));
                }
                if ("ONGOING".equals(team.getStatus()) && team.getStartTime().isBefore(now.minusHours(8))) {
                    finishInternal(team, true);
                }
            } catch (Exception ignored) {
            }
        }
    }

    public TeamMember requireMemberOrThrow(Long teamId, Long userId) {
        TeamMember m = member(teamId, userId);
        if (m == null || !"APPROVED".equals(m.getStatus())) throw new BizException(403, "不是队伍成员");
        return m;
    }

    public List<Team> adminList(String status) {
        LambdaQueryWrapper<Team> q = new LambdaQueryWrapper<Team>().orderByDesc(Team::getCreatedAt);
        if (status != null && !status.isBlank()) q.eq(Team::getStatus, status);
        return teamMapper.selectList(q);
    }

    private String str(Object v, String def) {
        return v == null || String.valueOf(v).isBlank() ? def : String.valueOf(v);
    }

    private Long longVal(Object v) {
        try { return Long.valueOf(String.valueOf(v)); } catch (Exception e) { return null; }
    }

    private Integer intVal(Object v, int def) {
        try { return Integer.valueOf(String.valueOf(v)); } catch (Exception e) { return def; }
    }

    private Double doubleVal(Object v, Double def) {
        try { return Double.valueOf(String.valueOf(v)); } catch (Exception e) { return def; }
    }

    private LocalDateTime parseTime(String value) {
        if (value == null || value.isBlank()) return null;
        try {
            return LocalDateTime.parse(value, DATE_TIME);
        } catch (Exception e) {
            try { return LocalDateTime.parse(value); } catch (Exception ex) { return null; }
        }
    }
}
