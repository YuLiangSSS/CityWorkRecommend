package com.xiangyou.citywalk.service;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.xiangyou.citywalk.common.BizException;
import com.xiangyou.citywalk.entity.AppUser;
import com.xiangyou.citywalk.entity.Route;
import com.xiangyou.citywalk.entity.RouteSpot;
import com.xiangyou.citywalk.mapper.AppUserMapper;
import com.xiangyou.citywalk.mapper.RouteMapper;
import com.xiangyou.citywalk.mapper.RouteSpotMapper;
import com.xiangyou.citywalk.util.DistanceUtil;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * 巷游 VIP「自定义路线」：每月 3 次提交额度，提交即自动做合理性预检，
 * 预检不过直接 REJECTED（不占次数，自动返还），通过则 PENDING 交后台人工审核。
 */
@Service
@RequiredArgsConstructor
public class CustomRouteService {

    public static final int MONTHLY_QUOTA = 3;

    private final RouteMapper routeMapper;
    private final RouteSpotMapper spotMapper;
    private final AppUserMapper userMapper;
    private final DfaFilter dfaFilter;
    private final ContentModerationService contentModerationService;

    public Map<String, Object> quota(Long userId) {
        AppUser user = userMapper.selectById(userId);
        boolean vip = isVip(user);
        long used = usedThisMonth(userId);
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("isVip", vip);
        map.put("monthlyQuota", MONTHLY_QUOTA);
        map.put("used", used);
        map.put("remaining", vip ? Math.max(0, MONTHLY_QUOTA - (int) used) : 0);
        map.put("month", LocalDate.now().toString().substring(0, 7));
        return map;
    }

    public boolean isVip(AppUser user) {
        if (user == null || user.getVipLevel() == null || user.getVipLevel() <= 0) return false;
        return user.getVipExpireAt() == null || user.getVipExpireAt().isAfter(LocalDateTime.now());
    }

    private long usedThisMonth(Long userId) {
        LocalDateTime monthStart = LocalDate.now().withDayOfMonth(1).atStartOfDay();
        return routeMapper.selectCount(new LambdaQueryWrapper<Route>()
                .eq(Route::getCreatorId, userId)
                .eq(Route::getOfficial, false)
                .ge(Route::getCreatedAt, monthStart)
                .ne(Route::getStatus, "REJECTED"));
    }

    public List<Map<String, Object>> mine(Long userId) {
        List<Route> routes = routeMapper.selectList(new LambdaQueryWrapper<Route>()
                .eq(Route::getCreatorId, userId).eq(Route::getOfficial, false)
                .orderByDesc(Route::getCreatedAt));
        List<Map<String, Object>> list = new ArrayList<>();
        for (Route route : routes) list.add(toView(route));
        return list;
    }

    @Transactional
    public Map<String, Object> submit(Long userId, Map<String, Object> body) {
        AppUser user = userMapper.selectById(userId);
        if (!isVip(user)) throw new BizException(403, "自定义路线是巷游 VIP 会员专属功能，开通会员后即可体验");
        Map<String, Object> quota = quota(userId);
        if (((Number) quota.get("remaining")).intValue() <= 0) throw new BizException("本月自定义路线次数已用完（每月 " + MONTHLY_QUOTA + " 次）");

        String title = str(body.get("title"));
        String description = str(body.get("description"));
        String city = str(body.get("city"));
        if (title == null || title.trim().length() < 2) throw new BizException("请填写路线标题");
        if (title.trim().length() > 120) throw new BizException("路线标题最多 120 字");
        if (city == null || city.trim().isEmpty()) throw new BizException("请填写所在城市");
        if (description == null || description.trim().length() < 10) throw new BizException("请填写不少于 10 字的路线介绍");

        List<Map<String, Object>> rawSpots = castList(body.get("spots"));
        if (rawSpots.size() < 2) throw new BizException("请至少用腾讯地图选择 2 个打卡点");
        if (rawSpots.size() > 12) throw new BizException("一条路线最多 12 个打卡点");
        List<SpotInput> spots = new ArrayList<>();
        for (int i = 0; i < rawSpots.size(); i++) {
            Map<String, Object> raw = rawSpots.get(i);
            String name = str(raw.get("name"));
            if (name == null || name.trim().isEmpty()) throw new BizException("第 " + (i + 1) + " 个打卡点缺少名称");
            Double lat = doubleVal(raw.get("lat"));
            Double lng = doubleVal(raw.get("lng"));
            if (lat == null || lng == null) throw new BizException("第 " + (i + 1) + " 个打卡点请用地图选点填写经纬度");
            SpotInput s = new SpotInput();
            s.name = name.trim();
            s.address = str(raw.get("address")) == null ? "" : str(raw.get("address"));
            s.description = str(raw.get("description")) == null ? "" : str(raw.get("description"));
            s.imageUrl = str(raw.get("imageUrl")) == null ? "" : str(raw.get("imageUrl"));
            s.lat = lat;
            s.lng = lng;
            spots.add(s);
        }

        String rejectReason = checkReasonable(spots);
        if (rejectReason == null) rejectReason = checkModeration(title, description, str(body.get("tags")));

        Route route = new Route();
        route.setTitle(title.trim());
        route.setSubtitle(str(body.get("subtitle")) == null ? "" : str(body.get("subtitle")).trim());
        route.setCity(city.trim());
        route.setDescription(description.trim());
        route.setCoverUrl(str(body.get("coverUrl")) == null ? "" : str(body.get("coverUrl")).trim());
        route.setDifficulty(str(body.get("difficulty")) == null ? "轻松" : str(body.get("difficulty")).trim());
        route.setDurationMin(intVal(body.get("durationMin"), 90));
        BigDecimal distance = distanceValue(body.get("distanceKm"), spots);
        if (distance.compareTo(BigDecimal.valueOf(9999.99)) > 0) distance = BigDecimal.valueOf(9999.99);
        route.setDistanceKm(distance);
        route.setCalories(intVal(body.get("calories"), 200));
        route.setTags(tagsValue(body.get("tags")));
        route.setOfficial(false);
        route.setCreatorId(userId);
        route.setViewCount(0);
        route.setFavoriteCount(0);
        route.setCheckinCount(0);
        route.setHotScore(0.0);
        route.setStatus(rejectReason == null ? "PENDING" : "REJECTED");
        route.setAuditReason(rejectReason == null ? "自动预检通过，待人工复核" : rejectReason);
        route.setCreatedAt(LocalDateTime.now());
        route.setUpdatedAt(LocalDateTime.now());
        routeMapper.insert(route);

        int seq = 1;
        for (SpotInput s : spots) {
            RouteSpot spot = new RouteSpot();
            spot.setRouteId(route.getId());
            spot.setSeqNo(seq++);
            spot.setName(s.name);
            spot.setAddress(s.address);
            spot.setLat(s.lat);
            spot.setLng(s.lng);
            spot.setDescription(s.description);
            spot.setImageUrl(s.imageUrl);
            spotMapper.insert(spot);
        }

        Map<String, Object> result = toView(route);
        result.put("quota", quota(userId));
        result.put("message", rejectReason == null
                ? "已提交，等待管理员复核（不通过将自动返还次数）"
                : "系统自动审核不通过：" + rejectReason + "。本次不消耗次数，已自动返还");
        return result;
    }

    private String checkReasonable(List<SpotInput> spots) {
        double total = 0;
        for (int i = 0; i < spots.size(); i++) {
            SpotInput s = spots.get(i);
            if (s.lat < -90 || s.lat > 90 || s.lng < -180 || s.lng > 180) return "第 " + (i + 1) + " 个打卡点经纬度超出范围，路线不合理";
            if (s.lat < 18 || s.lat > 54 || s.lng < 73 || s.lng > 136) return "第 " + (i + 1) + " 个打卡点不在中国境内，路线不合理";
        }
        for (int i = 1; i < spots.size(); i++) {
            SpotInput prev = spots.get(i - 1), cur = spots.get(i);
            double d = DistanceUtil.km(prev.lat, prev.lng, cur.lat, cur.lng);
            total += d;
            if (d > 30) return "第 " + i + " 个与第 " + (i + 1) + " 个打卡点相距约 " + Math.round(d) + " 公里，路线跨度不合理";
        }
        if (total > 100) return "路线全程约 " + Math.round(total) + " 公里，不适合 CityWalk";
        return null;
    }

    private String checkModeration(String title, String description, String tags) {
        String text = (title == null ? "" : title) + "\n" + (description == null ? "" : description) + "\n" + (tags == null ? "" : tags);
        List<String> hits = dfaFilter.match(text);
        if (!hits.isEmpty()) return "内容包含敏感词：" + String.join("、", hits);
        Map<String, Object> moderation = contentModerationService.checkText(text);
        if ("BLOCK".equals(String.valueOf(moderation.get("status")))) return "文本内容审核未通过：" + moderation.get("label");
        return null;
    }

    private Map<String, Object> toView(Route r) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", r.getId());
        m.put("title", r.getTitle());
        m.put("subtitle", r.getSubtitle());
        m.put("coverUrl", r.getCoverUrl());
        m.put("city", r.getCity());
        m.put("description", r.getDescription());
        m.put("durationMin", r.getDurationMin());
        m.put("distanceKm", r.getDistanceKm());
        m.put("difficulty", r.getDifficulty());
        m.put("calories", r.getCalories());
        m.put("tags", r.getTags());
        m.put("status", r.getStatus());
        m.put("auditReason", r.getAuditReason());
        m.put("official", r.getOfficial());
        m.put("createdAt", r.getCreatedAt());
        m.put("spots", spotMapper.selectList(new LambdaQueryWrapper<RouteSpot>()
                .eq(RouteSpot::getRouteId, r.getId()).orderByAsc(RouteSpot::getSeqNo)));
        return m;
    }

    @SuppressWarnings("unchecked")
    private List<Map<String, Object>> castList(Object value) {
        List<Map<String, Object>> list = new ArrayList<>();
        if (value instanceof List) for (Object item : (List<?>) value) if (item instanceof Map) list.add((Map<String, Object>) item);
        return list;
    }

    private BigDecimal distanceValue(Object value, List<SpotInput> spots) {
        Double n = doubleVal(value);
        if (n != null && n > 0) return BigDecimal.valueOf(n).setScale(2, RoundingMode.HALF_UP);
        double total = 0;
        for (int i = 1; i < spots.size(); i++) total += DistanceUtil.km(spots.get(i - 1).lat, spots.get(i - 1).lng, spots.get(i).lat, spots.get(i).lng);
        return BigDecimal.valueOf(Math.round(total * 100.0) / 100.0).setScale(2, RoundingMode.HALF_UP);
    }

    private String tagsValue(Object value) {
        if (value instanceof List) {
            List<String> list = new ArrayList<>();
            for (Object x : (List<?>) value) if (x != null) list.add(String.valueOf(x).trim());
            return String.join(",", list);
        }
        return value == null ? "" : String.valueOf(value);
    }

    private String str(Object v) { return v == null ? null : String.valueOf(v); }
    private Double doubleVal(Object v) { try { return v == null ? null : Double.valueOf(String.valueOf(v)); } catch (Exception e) { return null; } }
    private int intVal(Object v, int def) { try { return v == null ? def : (int) Double.parseDouble(String.valueOf(v)); } catch (Exception e) { return def; } }

    private static class SpotInput {
        String name;
        String address;
        String description;
        String imageUrl;
        double lat;
        double lng;
    }
}
