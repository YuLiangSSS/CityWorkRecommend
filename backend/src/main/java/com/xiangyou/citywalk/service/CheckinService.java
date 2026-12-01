package com.xiangyou.citywalk.service;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.xiangyou.citywalk.common.BizException;
import com.xiangyou.citywalk.entity.*;
import com.xiangyou.citywalk.mapper.*;
import com.xiangyou.citywalk.util.DistanceUtil;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class CheckinService {

    private final CheckinMapper checkinMapper;
    private final RouteMapper routeMapper;
    private final RouteSpotMapper spotMapper;
    private final TeamService teamService;
    private final UserRouteBehaviorMapper behaviorMapper;
    private final RedisSupport redisSupport;

    @Transactional
    public Map<String, Object> checkin(Long userId, Map<String, Object> body) {
        Long routeId = longVal(body.get("routeId"));
        Long spotId = longVal(body.get("spotId"));
        Long teamId = longVal(body.get("teamId"));
        Double lat = doubleVal(body.get("lat"));
        Double lng = doubleVal(body.get("lng"));
        Double accuracy = doubleVal(body.get("accuracy"));
        if (routeId == null || spotId == null || lat == null || lng == null) {
            throw new BizException("缺少打卡位置信息");
        }
        if (accuracy != null && accuracy < 0) {
            throw new BizException("无效的定位精度");
        }
        RouteSpot spot = spotMapper.selectById(spotId);
        if (spot == null || !spot.getRouteId().equals(routeId)) throw new BizException("打卡点不存在");
        if (teamId != null) {
            teamService.requireMemberOrThrow(teamId, userId);
        }
        double distance = DistanceUtil.meters(lat, lng, spot.getLat(), spot.getLng());
        if (distance > 50) {
            throw new BizException(String.format("距离打卡点 %.0f 米，需要进入 50 米范围内", distance));
        }
        Checkin exists = checkinMapper.selectOne(new LambdaQueryWrapper<Checkin>()
                .eq(Checkin::getUserId, userId).eq(Checkin::getSpotId, spotId)
                .eq(Checkin::getStatus, "SUCCESS"));
        if (exists != null) throw new BizException("这个点已经打过卡了");

        List<RouteSpot> spots = spotMapper.selectList(new LambdaQueryWrapper<RouteSpot>()
                .eq(RouteSpot::getRouteId, routeId).orderByAsc(RouteSpot::getSeqNo));
        int index = -1;
        for (int i = 0; i < spots.size(); i++) if (spots.get(i).getId().equals(spotId)) index = i;
        if (index > 0) {
            RouteSpot previous = spots.get(index - 1);
            long prev = checkinMapper.selectCount(new LambdaQueryWrapper<Checkin>()
                    .eq(Checkin::getUserId, userId).eq(Checkin::getSpotId, previous.getId())
                    .eq(Checkin::getStatus, "SUCCESS"));
            if (prev == 0) {
                throw new BizException("请先完成「" + previous.getName() + "」的打卡");
            }
        }
        String status = accuracy != null && accuracy > 100 ? "REVIEW" : "SUCCESS";
        Checkin checkin = new Checkin();
        checkin.setUserId(userId);
        checkin.setRouteId(routeId);
        checkin.setSpotId(spotId);
        checkin.setTeamId(teamId);
        checkin.setLat(lat);
        checkin.setLng(lng);
        checkin.setDistanceM(Math.round(distance * 10.0) / 10.0);
        checkin.setAccuracy(accuracy);
        checkin.setStatus(status);
        checkin.setCreatedAt(LocalDateTime.now());
        checkinMapper.insert(checkin);

        if ("SUCCESS".equals(status)) {
            Route route = routeMapper.selectById(routeId);
            if (route != null) {
                route.setCheckinCount((route.getCheckinCount() == null ? 0 : route.getCheckinCount()) + 1);
                route.setHotScore((route.getHotScore() == null ? 0 : route.getHotScore()) + 3);
                routeMapper.updateById(route);
            }
            redisSupport.addHot(routeId, 3);
            UserRouteBehavior behavior = new UserRouteBehavior();
            behavior.setUserId(userId);
            behavior.setRouteId(routeId);
            behavior.setType("CHECKIN");
            behavior.setWeight(3.0);
            behavior.setCreatedAt(LocalDateTime.now());
            behaviorMapper.insert(behavior);
        }
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("checkin", checkin);
        result.put("spot", spot);
        result.put("distanceM", checkin.getDistanceM());
        result.put("status", status);
        result.put("message", "SUCCESS".equals(status) ? "打卡成功，足迹已点亮" : "定位精度较低，已转人工复核");
        result.put("progress", progress(userId, routeId));
        return result;
    }

    public List<Map<String, Object>> my(Long userId, Long routeId) {
        LambdaQueryWrapper<Checkin> q = new LambdaQueryWrapper<Checkin>()
                .eq(Checkin::getUserId, userId).orderByDesc(Checkin::getCreatedAt);
        if (routeId != null) q.eq(Checkin::getRouteId, routeId);
        List<Checkin> list = checkinMapper.selectList(q);
        return list.stream().map(c -> {
            RouteSpot spot = spotMapper.selectById(c.getSpotId());
            Route route = routeMapper.selectById(c.getRouteId());
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("id", c.getId());
            m.put("routeId", c.getRouteId());
            m.put("routeTitle", route == null ? null : route.getTitle());
            m.put("coverUrl", route == null ? null : route.getCoverUrl());
            m.put("spotId", c.getSpotId());
            m.put("spotName", spot == null ? null : spot.getName());
            m.put("lat", spot == null ? c.getLat() : spot.getLat());
            m.put("lng", spot == null ? c.getLng() : spot.getLng());
            m.put("status", c.getStatus());
            m.put("distanceM", c.getDistanceM());
            m.put("createdAt", c.getCreatedAt());
            return m;
        }).collect(Collectors.toList());
    }

    public Map<String, Object> progress(Long userId, Long routeId) {
        List<RouteSpot> spots = spotMapper.selectList(new LambdaQueryWrapper<RouteSpot>()
                .eq(RouteSpot::getRouteId, routeId).orderByAsc(RouteSpot::getSeqNo));
        List<Checkin> checkins = checkinMapper.selectList(new LambdaQueryWrapper<Checkin>()
                .eq(Checkin::getUserId, userId).eq(Checkin::getRouteId, routeId)
                .eq(Checkin::getStatus, "SUCCESS").orderByAsc(Checkin::getCreatedAt));
        Set<Long> checkedIds = checkins.stream().map(Checkin::getSpotId).collect(Collectors.toSet());
        List<Map<String, Object>> items = new ArrayList<>();
        for (RouteSpot spot : spots) {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("spotId", spot.getId());
            m.put("seqNo", spot.getSeqNo());
            m.put("name", spot.getName());
            m.put("checked", checkedIds.contains(spot.getId()));
            m.put("lat", spot.getLat());
            m.put("lng", spot.getLng());
            items.add(m);
        }
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("total", spots.size());
        result.put("checked", checkedIds.size());
        result.put("completed", !spots.isEmpty() && checkedIds.size() >= spots.size());
        result.put("spots", items);
        return result;
    }

    public Map<String, Object> footprints(Long userId) {
        List<Checkin> checkins = checkinMapper.selectList(new LambdaQueryWrapper<Checkin>()
                .eq(Checkin::getUserId, userId).eq(Checkin::getStatus, "SUCCESS")
                .orderByAsc(Checkin::getCreatedAt));
        List<Map<String, Object>> points = new ArrayList<>();
        Map<Long, List<Map<String, Object>>> byRoute = new LinkedHashMap<>();
        for (Checkin c : checkins) {
            RouteSpot spot = spotMapper.selectById(c.getSpotId());
            Route route = routeMapper.selectById(c.getRouteId());
            if (spot == null) continue;
            Map<String, Object> p = new LinkedHashMap<>();
            p.put("id", c.getId());
            p.put("routeId", c.getRouteId());
            p.put("spotId", c.getSpotId());
            p.put("name", spot.getName());
            p.put("lat", spot.getLat());
            p.put("lng", spot.getLng());
            p.put("checkedAt", c.getCreatedAt());
            points.add(p);
            Map<String, Object> line = new LinkedHashMap<>(p);
            line.put("routeTitle", route == null ? "CityWalk" : route.getTitle());
            line.put("coverUrl", route == null ? null : route.getCoverUrl());
            byRoute.computeIfAbsent(c.getRouteId(), k -> new ArrayList<>()).add(line);
        }
        List<Map<String, Object>> routes = new ArrayList<>();
        for (Map.Entry<Long, List<Map<String, Object>>> entry : byRoute.entrySet()) {
            Map<String, Object> r = new LinkedHashMap<>();
            r.put("routeId", entry.getKey());
            r.put("title", entry.getValue().get(0).get("routeTitle"));
            r.put("coverUrl", entry.getValue().get(0).get("coverUrl"));
            r.put("points", entry.getValue());
            routes.add(r);
        }
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("points", points);
        result.put("routes", routes);
        result.put("total", points.size());
        return result;
    }

    private Long longVal(Object v) {
        try { return Long.valueOf(String.valueOf(v)); } catch (Exception e) { return null; }
    }

    private Double doubleVal(Object v) {
        try { return Double.valueOf(String.valueOf(v)); } catch (Exception e) { return null; }
    }
}
