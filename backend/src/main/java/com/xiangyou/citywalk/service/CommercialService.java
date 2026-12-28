package com.xiangyou.citywalk.service;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.xiangyou.citywalk.common.BizException;
import com.xiangyou.citywalk.entity.*;
import com.xiangyou.citywalk.mapper.*;
import com.xiangyou.citywalk.util.DistanceUtil;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class CommercialService {

    private final MerchantMapper merchantMapper;
    private final CouponTemplateMapper couponMapper;
    private final UserCouponMapper userCouponMapper;
    private final AppUserMapper userMapper;
    private final VipOrderMapper vipOrderMapper;
    private final RouteSpotMapper routeSpotMapper;

    public List<Map<String, Object>> merchants(Double lat, Double lng, String category) {
        LambdaQueryWrapper<Merchant> q = new LambdaQueryWrapper<Merchant>().eq(Merchant::getStatus, "ACTIVE");
        if (category != null && !category.isBlank()) q.eq(Merchant::getCategory, category);
        return merchantMapper.selectList(q).stream().map(m -> merchantView(m, lat, lng)).collect(Collectors.toList());
    }

    public List<Map<String, Object>> nearbyCoupons(Long userId, Long spotId, Double lat, Double lng) {
        if (spotId != null) {
            RouteSpot spot = routeSpotMapper.selectById(spotId);
            if (spot != null && (lat == null || lng == null)) {
                lat = spot.getLat();
                lng = spot.getLng();
            }
        }
        List<Merchant> merchants = merchantMapper.selectList(new LambdaQueryWrapper<Merchant>()
                .eq(Merchant::getStatus, "ACTIVE"));
        Map<Long, Merchant> merchantMap = merchants.stream().collect(Collectors.toMap(Merchant::getId, m -> m));
        List<CouponTemplate> coupons = couponMapper.selectList(new LambdaQueryWrapper<CouponTemplate>()
                .eq(CouponTemplate::getStatus, "ACTIVE").orderByDesc(CouponTemplate::getCreatedAt));
        List<Map<String, Object>> result = new ArrayList<>();
        for (CouponTemplate coupon : coupons) {
            Merchant merchant = merchantMap.get(coupon.getMerchantId());
            if (merchant == null) continue;
            double distance = -1;
            if (lat != null && lng != null && merchant.getLat() != null) {
                distance = DistanceUtil.km(lat, lng, merchant.getLat(), merchant.getLng());
                if (distance > 5) continue;
            }
            boolean claimed = userId != null && userCouponMapper.selectCount(new LambdaQueryWrapper<UserCoupon>()
                    .eq(UserCoupon::getUserId, userId).eq(UserCoupon::getCouponId, coupon.getId())) > 0;
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("id", coupon.getId());
            m.put("title", coupon.getTitle());
            m.put("discountDesc", coupon.getDiscountDesc());
            m.put("expireAt", coupon.getExpireAt());
            m.put("remaining", Math.max(0, coupon.getTotal() - coupon.getClaimed()));
            m.put("claimed", claimed);
            m.put("distanceKm", distance < 0 ? null : Math.round(distance * 10.0) / 10.0);
            m.put("jumpAppId", coupon.getJumpAppId());
            m.put("jumpPath", coupon.getJumpPath());
            m.put("claimRadiusM", coupon.getClaimRadiusM());
            m.put("merchant", merchantView(merchant, lat, lng));
            result.add(m);
        }
        result.sort(Comparator.comparingDouble(x -> x.get("distanceKm") == null ? 999 : (double) x.get("distanceKm")));
        return result;
    }

    @Transactional
    public Map<String, Object> claim(Long userId, Long couponId) {
        CouponTemplate coupon = couponMapper.selectById(couponId);
        if (coupon == null || !"ACTIVE".equals(coupon.getStatus())) throw new BizException("优惠券已下架");
        if (coupon.getClaimed() >= coupon.getTotal()) throw new BizException("优惠券已领完");
        UserCoupon exists = userCouponMapper.selectOne(new LambdaQueryWrapper<UserCoupon>()
                .eq(UserCoupon::getUserId, userId).eq(UserCoupon::getCouponId, couponId));
        if (exists != null) return userCouponView(exists);
        UserCoupon userCoupon = new UserCoupon();
        userCoupon.setUserId(userId);
        userCoupon.setCouponId(couponId);
        userCoupon.setCode("CW" + System.currentTimeMillis() + String.format("%03d", new Random().nextInt(1000)));
        userCoupon.setStatus("UNUSED");
        userCoupon.setClaimedAt(LocalDateTime.now());
        userCouponMapper.insert(userCoupon);
        coupon.setClaimed((coupon.getClaimed() == null ? 0 : coupon.getClaimed()) + 1);
        couponMapper.updateById(coupon);
        return userCouponView(userCoupon);
    }

    public List<Map<String, Object>> myCoupons(Long userId, String status) {
        LambdaQueryWrapper<UserCoupon> q = new LambdaQueryWrapper<UserCoupon>()
                .eq(UserCoupon::getUserId, userId).orderByDesc(UserCoupon::getClaimedAt);
        if (status != null && !status.isBlank()) q.eq(UserCoupon::getStatus, status);
        return userCouponMapper.selectList(q).stream().map(this::userCouponView).collect(Collectors.toList());
    }

    @Transactional
    public Map<String, Object> use(Long userId, Long couponId, String code) {
        UserCoupon userCoupon = userCouponMapper.selectOne(new LambdaQueryWrapper<UserCoupon>()
                .eq(UserCoupon::getUserId, userId).eq(UserCoupon::getCouponId, couponId));
        if (userCoupon == null) throw new BizException("请先领取优惠券");
        if (!"UNUSED".equals(userCoupon.getStatus())) throw new BizException("优惠券不可用");
        if (code != null && !code.isBlank() && !code.equals(userCoupon.getCode())) throw new BizException("券码不正确");
        userCoupon.setStatus("USED");
        userCoupon.setUsedAt(LocalDateTime.now());
        userCouponMapper.updateById(userCoupon);
        CouponTemplate coupon = couponMapper.selectById(couponId);
        if (coupon != null) {
            coupon.setUsedCount((coupon.getUsedCount() == null ? 0 : coupon.getUsedCount()) + 1);
            couponMapper.updateById(coupon);
        }
        return userCouponView(userCoupon);
    }

    public List<Map<String, Object>> membershipPlans() {
        return List.of(
                plan("VIP_MONTH", "月卡", 19.90, 30, "无限发起组队 · 自定义路线 3 次/月 · 优先展示 · 专属标识"),
                plan("VIP_SEASON", "季卡", 49.90, 90, "无限发起组队 · 自定义路线 3 次/月 · 优先展示 · 专属标识"),
                plan("VIP_YEAR", "年卡", 168.00, 365, "无限发起组队 · 自定义路线 3 次/月 · 优先展示 · 专属标识")
        );
    }

    @Transactional
    public Map<String, Object> createOrder(Long userId, String planId) {
        Map<String, Object> plan = membershipPlans().stream().filter(p -> p.get("id").equals(planId))
                .findFirst().orElseThrow(() -> new BizException("套餐不存在"));
        AppUser user = userMapper.selectById(userId);
        if (user == null) throw new BizException(404, "用户不存在");
        VipOrder order = new VipOrder();
        order.setUserId(userId);
        order.setPlanId(planId);
        order.setAmount(new BigDecimal(String.valueOf(plan.get("price"))));
        order.setStatus("PAID");
        order.setCreatedAt(LocalDateTime.now());
        vipOrderMapper.insert(order);
        LocalDateTime base = user.getVipExpireAt() != null && user.getVipExpireAt().isAfter(LocalDateTime.now())
                ? user.getVipExpireAt() : LocalDateTime.now();
        user.setVipLevel(1);
        user.setVipExpireAt(base.plusDays((Integer) plan.get("days")));
        userMapper.updateById(user);
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("orderId", order.getId());
        result.put("status", "PAID");
        result.put("payMode", "MOCK");
        result.put("message", "模拟支付成功，VIP 权益已生效");
        result.put("vipExpireAt", user.getVipExpireAt());
        return result;
    }

    public Map<String, Object> membership(Long userId) {
        AppUser user = userMapper.selectById(userId);
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("vipLevel", user == null ? 0 : user.getVipLevel());
        map.put("expireAt", user == null ? null : user.getVipExpireAt());
        map.put("unlimitedTeams", user != null && user.getVipLevel() != null && user.getVipLevel() > 0);
        return map;
    }

    private Map<String, Object> merchantView(Merchant m, Double lat, Double lng) {
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("id", m.getId());
        map.put("name", m.getName());
        map.put("category", m.getCategory());
        map.put("address", m.getAddress());
        map.put("lat", m.getLat());
        map.put("lng", m.getLng());
        map.put("description", m.getDescription());
        map.put("phone", m.getPhone());
        if (lat != null && lng != null && m.getLat() != null && m.getLng() != null) {
            map.put("distanceKm", Math.round(DistanceUtil.km(lat, lng, m.getLat(), m.getLng()) * 10.0) / 10.0);
        }
        return map;
    }

    private Map<String, Object> userCouponView(UserCoupon userCoupon) {
        CouponTemplate coupon = couponMapper.selectById(userCoupon.getCouponId());
        Merchant merchant = coupon == null ? null : merchantMapper.selectById(coupon.getMerchantId());
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("id", userCoupon.getId());
        map.put("couponId", userCoupon.getCouponId());
        map.put("code", userCoupon.getCode());
        map.put("status", userCoupon.getStatus());
        map.put("claimedAt", userCoupon.getClaimedAt());
        map.put("usedAt", userCoupon.getUsedAt());
        if (coupon != null) {
            map.put("title", coupon.getTitle());
            map.put("discountDesc", coupon.getDiscountDesc());
            map.put("expireAt", coupon.getExpireAt());
            map.put("commissionRate", coupon.getCommissionRate());
            map.put("jumpAppId", coupon.getJumpAppId());
            map.put("jumpPath", coupon.getJumpPath());
            map.put("claimRadiusM", coupon.getClaimRadiusM());
        }
        if (merchant != null) {
            map.put("merchantName", merchant.getName());
            map.put("merchantAddress", merchant.getAddress());
        }
        return map;
    }

    private Map<String, Object> plan(String id, String name, double price, int days, String perks) {
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("id", id);
        map.put("name", name);
        map.put("price", price);
        map.put("days", days);
        map.put("perks", perks);
        return map;
    }
}
