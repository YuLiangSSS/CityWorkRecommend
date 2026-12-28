package com.xiangyou.citywalk.service;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.xiangyou.citywalk.common.BizException;
import com.xiangyou.citywalk.common.PageResult;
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
public class RouteService {

    private final RouteMapper routeMapper;
    private final RouteSpotMapper spotMapper;
    private final UserFavoriteMapper favoriteMapper;
    private final UserRouteBehaviorMapper behaviorMapper;
    private final CheckinMapper checkinMapper;
    private final RecommendationService recommendationService;
    private final RedisSupport redisSupport;

    public List<Map<String, Object>> recommend(Long userId, Double lat, Double lng, int limit) {
        return recommendationService.recommend(userId, lat, lng, limit).stream().map(item -> {
            Map<String, Object> map = new LinkedHashMap<>();
            Route route = (Route) item.get("route");
            map.put("route", routeView(route, lat, lng));
            map.put("reason", item.get("reason"));
            map.put("score", item.get("score"));
            map.put("matchedTags", item.get("matchedTags"));
            map.put("distanceKm", item.get("distanceKm"));
            return map;
        }).collect(Collectors.toList());
    }

    public List<Map<String, Object>> hot(int limit, Double lat, Double lng) {
        List<Long> ids = new ArrayList<>();
        try {
            redisSupport.topHot(limit).forEach(id -> ids.add(Long.valueOf(id)));
        } catch (Exception ignored) {
        }
        List<Route> routes = routeMapper.selectList(new LambdaQueryWrapper<Route>()
                .eq(Route::getStatus, "PUBLISHED").orderByDesc(Route::getHotScore).last("limit " + Math.max(limit, 20)));
        if (!ids.isEmpty()) {
            Map<Long, Route> byId = routes.stream().collect(Collectors.toMap(Route::getId, r -> r));
            List<Route> ordered = new ArrayList<>();
            ids.forEach(id -> {
                if (byId.containsKey(id)) ordered.add(byId.get(id));
            });
            for (Route r : routes) {
                if (!ordered.contains(r)) ordered.add(r);
            }
            routes = ordered;
        }
        return routes.stream().limit(limit).map(r -> routeView(r, lat, lng)).collect(Collectors.toList());
    }

    public PageResult<Map<String, Object>> search(String keyword, String city, String distance,
                                                   String duration, String difficulty, String tag,
                                                   Double lat, Double lng, int page, int size) {
        LambdaQueryWrapper<Route> q = new LambdaQueryWrapper<Route>().eq(Route::getStatus, "PUBLISHED");
        if (keyword != null && !keyword.isBlank()) {
            q.and(w -> w.like(Route::getTitle, keyword).or().like(Route::getDescription, keyword)
                    .or().like(Route::getTags, keyword));
        }
        if (city != null && !city.isBlank()) q.eq(Route::getCity, city);
        if (difficulty != null && !difficulty.isBlank()) q.eq(Route::getDifficulty, difficulty);
        if (tag != null && !tag.isBlank()) q.like(Route::getTags, tag);
        if (duration != null && !duration.isBlank()) {
            String[] range = duration.split("-");
            if (range.length == 2) {
                try {
                    q.between(Route::getDurationMin, Integer.parseInt(range[0]), Integer.parseInt(range[1]));
                } catch (Exception ignored) {
                }
            } else if ("short".equals(duration)) {
                q.le(Route::getDurationMin, 120);
            } else if ("medium".equals(duration)) {
                q.gt(Route::getDurationMin, 120).le(Route::getDurationMin, 180);
            } else if ("long".equals(duration)) {
                q.gt(Route::getDurationMin, 180);
            }
        }
        q.orderByDesc(Route::getHotScore);
        List<Route> all = routeMapper.selectList(q);
        Map<Long, RouteSpot> first = firstSpots(all);
        double maxDistance = distance == null || distance.isBlank() ? -1
                : parseDouble(distance.toLowerCase().replace("km", "").trim(), -1);
        List<Map<String, Object>> filtered = new ArrayList<>();
        for (Route route : all) {
            Map<String, Object> view = routeView(route, lat, lng);
            if (maxDistance > 0 && lat != null && lng != null) {
                Double d = (Double) view.get("distanceFromUserKm");
                if (d == null || d > maxDistance) continue;
            }
            filtered.add(view);
        }
        int from = Math.max(0, (page - 1) * size);
        int to = Math.min(filtered.size(), from + size);
        List<Map<String, Object>> records = from >= filtered.size() ? List.of() : filtered.subList(from, to);
        return PageResult.of(records, filtered.size(), page, size);
    }

    public Map<String, Object> detail(Long id, Long userId, Double lat, Double lng) {
        Route route = requireRoute(id);
        Map<String, Object> view = routeView(route, lat, lng);
        List<RouteSpot> spots = spotMapper.selectList(new LambdaQueryWrapper<RouteSpot>()
                .eq(RouteSpot::getRouteId, id).orderByAsc(RouteSpot::getSeqNo));
        view.put("spots", spots);
        view.put("favorite", favoriteMapper.selectCount(new LambdaQueryWrapper<UserFavorite>()
                .eq(UserFavorite::getUserId, userId).eq(UserFavorite::getRouteId, id)) > 0);
        view.put("checkinState", checkinState(id, userId));
        return view;
    }

    public Route requireRoute(Long id) {
        Route route = routeMapper.selectById(id);
        if (route == null || "OFFLINE".equals(route.getStatus())) {
            throw new BizException(404, "路线不存在或已下架");
        }
        return route;
    }

    @Transactional
    public void favorite(Long userId, Long routeId, boolean add) {
        Route route = requireRoute(routeId);
        UserFavorite existing = favoriteMapper.selectOne(new LambdaQueryWrapper<UserFavorite>()
                .eq(UserFavorite::getUserId, userId).eq(UserFavorite::getRouteId, routeId));
        if (add && existing == null) {
            UserFavorite favorite = new UserFavorite();
            favorite.setUserId(userId);
            favorite.setRouteId(routeId);
            favorite.setCreatedAt(LocalDateTime.now());
            favoriteMapper.insert(favorite);
            route.setFavoriteCount((route.getFavoriteCount() == null ? 0 : route.getFavoriteCount()) + 1);
            route.setHotScore((route.getHotScore() == null ? 0 : route.getHotScore()) + 2);
            routeMapper.updateById(route);
            behavior(userId, routeId, "FAVORITE", 2);
            redisSupport.addHot(routeId, 2);
        } else if (!add && existing != null) {
            favoriteMapper.deleteById(existing.getId());
            route.setFavoriteCount(Math.max(0, (route.getFavoriteCount() == null ? 0 : route.getFavoriteCount()) - 1));
            route.setHotScore(Math.max(0, (route.getHotScore() == null ? 0 : route.getHotScore()) - 2));
            routeMapper.updateById(route);
        }
    }

    public PageResult<Map<String, Object>> favorites(Long userId, Double lat, Double lng, int page, int size) {
        Page<UserFavorite> p = favoriteMapper.selectPage(new Page<>(page, size),
                new LambdaQueryWrapper<UserFavorite>().eq(UserFavorite::getUserId, userId)
                        .orderByDesc(UserFavorite::getCreatedAt));
        List<Map<String, Object>> records = new ArrayList<>();
        for (UserFavorite f : p.getRecords()) {
            Route route = routeMapper.selectById(f.getRouteId());
            if (route != null) records.add(routeView(route, lat, lng));
        }
        return PageResult.of(records, p.getTotal(), page, size);
    }

    @Transactional
    public void recordView(Long userId, Long routeId) {
        Route route = routeMapper.selectById(routeId);
        if (route == null) return;
        route.setViewCount((route.getViewCount() == null ? 0 : route.getViewCount()) + 1);
        route.setHotScore((route.getHotScore() == null ? 0 : route.getHotScore()) + 1);
        routeMapper.updateById(route);
        behavior(userId, routeId, "VIEW", 1);
        redisSupport.addHot(routeId, 1);
    }

    public Map<String, Object> checkinState(Long routeId, Long userId) {
        List<RouteSpot> spots = spotMapper.selectList(new LambdaQueryWrapper<RouteSpot>()
                .eq(RouteSpot::getRouteId, routeId).orderByAsc(RouteSpot::getSeqNo));
        Set<Long> checked = checkinMapper.selectList(new LambdaQueryWrapper<Checkin>()
                        .eq(Checkin::getUserId, userId).eq(Checkin::getRouteId, routeId)
                        .eq(Checkin::getStatus, "SUCCESS"))
                .stream().map(Checkin::getSpotId).collect(Collectors.toSet());
        List<Map<String, Object>> items = new ArrayList<>();
        for (RouteSpot spot : spots) {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("spotId", spot.getId());
            m.put("seqNo", spot.getSeqNo());
            m.put("name", spot.getName());
            m.put("lat", spot.getLat());
            m.put("lng", spot.getLng());
            m.put("checked", checked.contains(spot.getId()));
            items.add(m);
        }
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("total", spots.size());
        result.put("checked", checked.size());
        result.put("completed", !spots.isEmpty() && checked.size() >= spots.size());
        result.put("spots", items);
        return result;
    }

    public Map<String, Object> sharePoster(Long routeId) {
        Route route = requireRoute(routeId);
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("routeId", route.getId());
        map.put("title", route.getTitle());
        map.put("subtitle", route.getSubtitle());
        map.put("coverUrl", route.getCoverUrl());
        map.put("distanceKm", route.getDistanceKm());
        map.put("durationMin", route.getDurationMin());
        map.put("tags", RecommendationService.tags(route));
        map.put("qrCodeUrl", "/uploads/qr-placeholder.png");
        map.put("sharePath", "/pages/routes/detail?id=" + routeId);
        map.put("slogan", "巷游 CityWalk · 于城市街巷间与同好相遇");
        return map;
    }

    public Map<String, Object> routeView(Route route, Double lat, Double lng) {
        if (route == null) return Map.of();
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("id", route.getId());
        map.put("title", route.getTitle());
        map.put("subtitle", route.getSubtitle());
        map.put("coverUrl", route.getCoverUrl());
        map.put("city", route.getCity());
        map.put("description", route.getDescription());
        map.put("durationMin", route.getDurationMin());
        map.put("distanceKm", route.getDistanceKm());
        map.put("difficulty", route.getDifficulty());
        map.put("calories", route.getCalories());
        map.put("tags", RecommendationService.tags(route));
        map.put("official", route.getOfficial());
        map.put("creatorId", route.getCreatorId());
        map.put("viewCount", route.getViewCount());
        map.put("favoriteCount", route.getFavoriteCount());
        map.put("checkinCount", route.getCheckinCount());
        map.put("hotScore", route.getHotScore());
        List<RouteSpot> spots = spotMapper.selectList(new LambdaQueryWrapper<RouteSpot>()
                .eq(RouteSpot::getRouteId, route.getId()).orderByAsc(RouteSpot::getSeqNo));
        if (!spots.isEmpty()) {
            RouteSpot first = spots.get(0);
            map.put("lat", first.getLat());
            map.put("lng", first.getLng());
            Map<String, Object> fs = new LinkedHashMap<>();
            fs.put("name", first.getName());
            fs.put("lat", first.getLat());
            fs.put("lng", first.getLng());
            map.put("firstSpot", fs);
            if (lat != null && lng != null) {
                map.put("distanceFromUserKm", Math.round(DistanceUtil.km(lat, lng, first.getLat(), first.getLng()) * 10.0) / 10.0);
            }
        }
        return map;
    }

    private Map<Long, RouteSpot> firstSpots(List<Route> routes) {
        if (routes.isEmpty()) return Map.of();
        List<RouteSpot> spots = spotMapper.selectList(new LambdaQueryWrapper<RouteSpot>()
                .in(RouteSpot::getRouteId, routes.stream().map(Route::getId).collect(Collectors.toList()))
                .orderByAsc(RouteSpot::getSeqNo));
        Map<Long, RouteSpot> result = new HashMap<>();
        for (RouteSpot spot : spots) result.putIfAbsent(spot.getRouteId(), spot);
        return result;
    }

    private void behavior(Long userId, Long routeId, String type, double weight) {
        UserRouteBehavior behavior = new UserRouteBehavior();
        behavior.setUserId(userId);
        behavior.setRouteId(routeId);
        behavior.setType(type);
        behavior.setWeight(weight);
        behavior.setCreatedAt(LocalDateTime.now());
        behaviorMapper.insert(behavior);
    }

    private double parseDouble(String value, double def) {
        try {
            return Double.parseDouble(value);
        } catch (Exception e) {
            return def;
        }
    }
}
