package com.xiangyou.citywalk.service;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.xiangyou.citywalk.entity.*;
import com.xiangyou.citywalk.mapper.*;
import com.xiangyou.citywalk.util.DistanceUtil;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.*;
import java.util.stream.Collectors;

/**
 * 改进协同过滤推荐：
 * 1) UserCF 找相似用户；2) ItemCF 找相似路线；
 * 3) 兴趣标签 Jaccard 匹配；4) LBS 空间距离指数衰减；5) 热度归一化。
 */
@Service
@RequiredArgsConstructor
public class RecommendationService {

    private final RouteMapper routeMapper;
    private final RouteSpotMapper spotMapper;
    private final UserInterestMapper interestMapper;
    private final UserRouteBehaviorMapper behaviorMapper;
    private final UserFavoriteMapper favoriteMapper;
    private final CheckinMapper checkinMapper;
    private final SysConfigMapper configMapper;
    private final AppUserMapper userMapper;

    public List<Map<String, Object>> recommend(Long userId, Double lat, Double lng, int limit) {
        AppUser user = userMapper.selectById(userId);
        List<Route> allRoutes = routeMapper.selectList(new LambdaQueryWrapper<Route>()
                .eq(Route::getStatus, "PUBLISHED"));
        List<Route> routes = allRoutes;
        if (user != null && user.getCity() != null && !user.getCity().isBlank()) {
            List<Route> sameCity = allRoutes.stream().filter(r -> user.getCity().equals(r.getCity()))
                    .collect(Collectors.toList());
            if (sameCity.size() >= Math.min(limit, 3)) {
                routes = sameCity;
            }
        }
        if (routes.isEmpty()) {
            return List.of();
        }
        Map<Long, RouteSpot> firstSpots = firstSpots(allRoutes);
        Map<String, Double> weights = weights();
        List<String> interests = interestMapper.selectList(new LambdaQueryWrapper<UserInterest>()
                        .eq(UserInterest::getUserId, userId))
                .stream().map(UserInterest::getTag).collect(Collectors.toList());

        List<UserRouteBehavior> allBehaviors = behaviorMapper.selectList(null);
        Map<Long, Map<Long, Double>> matrix = new HashMap<>();
        for (UserRouteBehavior b : allBehaviors) {
            if (b.getUserId() == null || b.getUserId() == 0L) continue;
            double weight = b.getWeight() == null ? 1 : b.getWeight();
            matrix.computeIfAbsent(b.getUserId(), k -> new HashMap<>())
                    .merge(b.getRouteId(), weight, Double::sum);
        }
        Map<Long, Double> mine = matrix.getOrDefault(userId, Map.of());
        boolean coldStart = mine.isEmpty() || interests.isEmpty();

        Map<Long, Double> userCf = userCf(matrix, mine);
        Map<Long, Double> itemCf = itemCf(matrix, mine);
        double maxHot = allRoutes.stream().mapToDouble(r -> r.getHotScore() == null ? 0 : r.getHotScore())
                .max().orElse(1);
        if (maxHot <= 0) maxHot = 1;

        Set<Long> favoriteIds = favoriteMapper.selectList(new LambdaQueryWrapper<UserFavorite>()
                        .eq(UserFavorite::getUserId, userId))
                .stream().map(UserFavorite::getRouteId).collect(Collectors.toSet());
        Set<Long> checkinIds = checkinMapper.selectList(new LambdaQueryWrapper<Checkin>()
                        .eq(Checkin::getUserId, userId))
                .stream().map(Checkin::getRouteId).collect(Collectors.toSet());

        List<Map<String, Object>> candidates = new ArrayList<>();
        for (Route route : routes) {
            if (favoriteIds.contains(route.getId()) || checkinIds.contains(route.getId())) {
                continue;
            }
            List<String> routeTags = tags(route);
            double tagScore = jaccard(interests, routeTags);
            double hotNorm = (route.getHotScore() == null ? 0 : route.getHotScore()) / maxHot;
            double distanceScore = 0;
            double distanceKm = -1;
            RouteSpot first = firstSpots.get(route.getId());
            if (lat != null && lng != null && first != null) {
                distanceKm = DistanceUtil.km(lat, lng, first.getLat(), first.getLng());
                distanceScore = Math.exp(-distanceKm / weights.getOrDefault("recommend.distanceDecayKm", 6.0));
            }
            double cfScore = 0.6 * userCf.getOrDefault(route.getId(), 0.0)
                    + 0.4 * itemCf.getOrDefault(route.getId(), 0.0);
            double score;
            if (coldStart) {
                score = 0.50 * tagScore + 0.30 * distanceScore + 0.20 * hotNorm;
            } else {
                score = weights.getOrDefault("recommend.cfWeight", 0.45) * cfScore
                        + weights.getOrDefault("recommend.interestWeight", 0.30) * tagScore
                        + weights.getOrDefault("recommend.distanceWeight", 0.15) * distanceScore
                        + weights.getOrDefault("recommend.hotWeight", 0.10) * hotNorm;
            }
            Map<String, Object> item = new LinkedHashMap<>();
            item.put("route", route);
            item.put("score", Math.round(score * 10000.0) / 10000.0);
            item.put("reason", reason(interests, routeTags, distanceKm, coldStart));
            item.put("matchedTags", routeTags.stream().filter(interests::contains).limit(3).collect(Collectors.toList()));
            item.put("distanceKm", distanceKm < 0 ? null : Math.round(distanceKm * 10.0) / 10.0);
            candidates.add(item);
        }
        candidates.sort((a, b) -> Double.compare((double) b.get("score"), (double) a.get("score")));
        if (candidates.size() < limit) {
            // 候选不足时用热门路线补齐，但始终排除已收藏/已打卡路线；同城不足时补其他城市。
            for (Route route : allRoutes) {
                if (candidates.size() >= limit) break;
                if (favoriteIds.contains(route.getId()) || checkinIds.contains(route.getId())) continue;
                boolean exists = candidates.stream().anyMatch(x -> ((Route) x.get("route")).getId().equals(route.getId()));
                if (!exists) {
                    RouteSpot first = firstSpots.get(route.getId());
                    double d = (lat != null && first != null) ? DistanceUtil.km(lat, lng, first.getLat(), first.getLng()) : -1;
                    Map<String, Object> item = new LinkedHashMap<>();
                    item.put("route", route);
                    item.put("score", 0.1);
                    item.put("reason", coldStart ? "城市热门，先从这条开始" : "换个城市，也许会遇到惊喜");
                    item.put("matchedTags", List.of());
                    item.put("distanceKm", d < 0 ? null : Math.round(d * 10.0) / 10.0);
                    candidates.add(item);
                }
            }
        }
        return candidates.stream().limit(limit).collect(Collectors.toList());
    }

    private Map<Long, Double> userCf(Map<Long, Map<Long, Double>> matrix, Map<Long, Double> mine) {
        Map<Long, Double> scores = new HashMap<>();
        if (mine.isEmpty()) return scores;
        for (Map.Entry<Long, Map<Long, Double>> entry : matrix.entrySet()) {
            if (entry.getKey().equals(0L)) continue;
            double sim = cosine(mine, entry.getValue());
            if (sim <= 0) continue;
            for (Map.Entry<Long, Double> routeScore : entry.getValue().entrySet()) {
                if (!mine.containsKey(routeScore.getKey())) {
                    scores.merge(routeScore.getKey(), sim * routeScore.getValue(), Double::sum);
                }
            }
        }
        normalize(scores);
        return scores;
    }

    private Map<Long, Double> itemCf(Map<Long, Map<Long, Double>> matrix, Map<Long, Double> mine) {
        Map<Long, Double> scores = new HashMap<>();
        if (mine.isEmpty()) return scores;
        Map<Long, Map<Long, Double>> itemVectors = new HashMap<>();
        for (Map.Entry<Long, Map<Long, Double>> userEntry : matrix.entrySet()) {
            for (Map.Entry<Long, Double> e : userEntry.getValue().entrySet()) {
                itemVectors.computeIfAbsent(e.getKey(), k -> new HashMap<>())
                        .put(userEntry.getKey(), e.getValue());
            }
        }
        for (Long seedRoute : mine.keySet()) {
            Map<Long, Double> seed = itemVectors.get(seedRoute);
            if (seed == null) continue;
            for (Map.Entry<Long, Map<Long, Double>> item : itemVectors.entrySet()) {
                if (item.getKey().equals(seedRoute) || mine.containsKey(item.getKey())) continue;
                double sim = cosine(seed, item.getValue());
                if (sim > 0) {
                    scores.merge(item.getKey(), sim * mine.get(seedRoute), Double::sum);
                }
            }
        }
        normalize(scores);
        return scores;
    }

    private void normalize(Map<Long, Double> scores) {
        double max = scores.values().stream().mapToDouble(Double::doubleValue).max().orElse(1);
        if (max > 1) {
            scores.replaceAll((k, v) -> v / max);
        }
    }

    private double cosine(Map<Long, Double> a, Map<Long, Double> b) {
        if (a.isEmpty() || b.isEmpty()) return 0;
        double dot = 0, na = 0, nb = 0;
        for (Double v : a.values()) na += v * v;
        for (Double v : b.values()) nb += v * v;
        for (Map.Entry<Long, Double> e : a.entrySet()) {
            dot += e.getValue() * b.getOrDefault(e.getKey(), 0.0);
        }
        if (na == 0 || nb == 0) return 0;
        return dot / (Math.sqrt(na) * Math.sqrt(nb));
    }

    private double jaccard(List<String> a, List<String> b) {
        if (a.isEmpty() || b.isEmpty()) return 0;
        Set<String> intersection = new HashSet<>(a);
        intersection.retainAll(b);
        Set<String> union = new HashSet<>(a);
        union.addAll(b);
        return union.isEmpty() ? 0 : (double) intersection.size() / union.size();
    }

    private String reason(List<String> interests, List<String> routeTags, double distanceKm, boolean coldStart) {
        Optional<String> match = routeTags.stream().filter(interests::contains).findFirst();
        if (match.isPresent()) {
            return "因为你喜欢「" + match.get() + "」";
        }
        if (distanceKm >= 0) {
            return String.format("距你 %.1f km，适合现在出发", distanceKm);
        }
        return coldStart ? "根据城市热门为你推荐" : "和你走过的地方很像";
    }

    private Map<Long, RouteSpot> firstSpots(List<Route> routes) {
        List<Long> ids = routes.stream().map(Route::getId).collect(Collectors.toList());
        List<RouteSpot> spots = spotMapper.selectList(new LambdaQueryWrapper<RouteSpot>()
                .in(RouteSpot::getRouteId, ids).orderByAsc(RouteSpot::getSeqNo));
        Map<Long, RouteSpot> map = new HashMap<>();
        for (RouteSpot spot : spots) {
            map.putIfAbsent(spot.getRouteId(), spot);
        }
        return map;
    }

    public static List<String> tags(Route route) {
        if (route.getTags() == null || route.getTags().isBlank()) return List.of();
        return Arrays.stream(route.getTags().split(",")).map(String::trim)
                .filter(s -> !s.isEmpty()).collect(Collectors.toList());
    }

    private Map<String, Double> weights() {
        Map<String, Double> map = new HashMap<>();
        for (SysConfig c : configMapper.selectList(null)) {
            try {
                map.put(c.getConfigKey(), Double.parseDouble(c.getConfigValue()));
            } catch (Exception ignored) {
            }
        }
        return map;
    }
}
