package com.xiangyou.citywalk.service;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.xiangyou.citywalk.common.BizException;
import com.xiangyou.citywalk.entity.AppUser;
import com.xiangyou.citywalk.entity.CouponTemplate;
import com.xiangyou.citywalk.entity.Merchant;
import com.xiangyou.citywalk.entity.Settlement;
import com.xiangyou.citywalk.mapper.AppUserMapper;
import com.xiangyou.citywalk.mapper.CouponTemplateMapper;
import com.xiangyou.citywalk.mapper.MerchantMapper;
import com.xiangyou.citywalk.mapper.SettlementMapper;
import com.xiangyou.citywalk.mapper.UserCouponMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * 商家端工作台：商家只能看到并维护自己的券模板与结算单。
 * 通过 app_user.merchant_id 绑定商家身份，角色必须为 MERCHANT。
 */
@Service
@RequiredArgsConstructor
public class MerchantPortalService {

    private final AppUserMapper userMapper;
    private final MerchantMapper merchantMapper;
    private final CouponTemplateMapper couponMapper;
    private final UserCouponMapper userCouponMapper;
    private final SettlementMapper settlementMapper;

    public Map<String, Object> profile(Long userId) {
        AppUser user = requireUser(userId);
        Merchant merchant = requireMerchant(user);
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("userId", user.getId());
        m.put("username", user.getUsername());
        m.put("nickname", user.getNickname());
        m.put("merchantId", merchant.getId());
        m.put("merchantName", merchant.getName());
        m.put("category", merchant.getCategory());
        m.put("contact", merchant.getContact());
        m.put("phone", merchant.getPhone());
        m.put("address", merchant.getAddress());
        m.put("lat", merchant.getLat());
        m.put("lng", merchant.getLng());
        m.put("description", merchant.getDescription());
        m.put("status", merchant.getStatus());
        return m;
    }

    public Map<String, Object> dashboard(Long userId) {
        Merchant merchant = requireMerchant(requireUser(userId));
        List<CouponTemplate> list = couponsRaw(merchant.getId());
        long active = list.stream().filter(c -> "ACTIVE".equals(c.getStatus())).count();
        int claimed = list.stream().mapToInt(c -> c.getClaimed() == null ? 0 : c.getClaimed()).sum();
        int used = list.stream().mapToInt(c -> c.getUsedCount() == null ? 0 : c.getUsedCount()).sum();
        int total = list.stream().mapToInt(c -> c.getTotal() == null ? 0 : c.getTotal()).sum();
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("merchantId", merchant.getId());
        m.put("merchantName", merchant.getName());
        m.put("couponCount", list.size());
        m.put("activeCouponCount", active);
        m.put("claimedCount", claimed);
        m.put("usedCount", used);
        m.put("totalQuota", total);
        m.put("remainingQuota", Math.max(0, total - claimed));
        m.put("usedRate", claimed == 0 ? 0 : Math.round(used * 1000.0 / claimed) / 10.0);
        m.put("settlementCount", settlementMapper.selectCount(new LambdaQueryWrapper<Settlement>()
                .eq(Settlement::getMerchantId, merchant.getId())));
        return m;
    }

    public List<Map<String, Object>> coupons(Long userId) {
        Merchant merchant = requireMerchant(requireUser(userId));
        List<Map<String, Object>> out = new ArrayList<>();
        for (CouponTemplate c : couponsRaw(merchant.getId())) out.add(toView(c));
        return out;
    }

    @Transactional
    public Map<String, Object> saveCoupon(Long userId, Long id, Map<String, Object> body) {
        Merchant merchant = requireMerchant(requireUser(userId));
        CouponTemplate coupon = id == null ? new CouponTemplate() : couponMapper.selectById(id);
        if (coupon == null || (id != null && !merchant.getId().equals(coupon.getMerchantId()))) {
            throw new BizException(404, "优惠券不存在或不属于当前商家");
        }
        if (id == null) {
            coupon.setMerchantId(merchant.getId());
            coupon.setClaimed(0);
            coupon.setUsedCount(0);
            coupon.setCreatedAt(LocalDateTime.now());
            coupon.setStatus("ACTIVE");
            coupon.setCommissionRate(new BigDecimal("0.10"));
            coupon.setClaimRadiusM(1000);
        }
        if (body.get("title") != null) coupon.setTitle(str(body.get("title"), coupon.getTitle()));
        if (body.get("discountDesc") != null) coupon.setDiscountDesc(str(body.get("discountDesc"), coupon.getDiscountDesc()));
        if (body.get("total") != null) coupon.setTotal(intVal(body.get("total"), coupon.getTotal() == null ? 100 : coupon.getTotal()));
        if (body.get("expireAt") != null) coupon.setExpireAt(timeVal(body.get("expireAt"), coupon.getExpireAt()));
        if (body.get("commissionRate") != null) coupon.setCommissionRate(new BigDecimal(String.valueOf(body.get("commissionRate"))));
        if (body.get("status") != null) coupon.setStatus(str(body.get("status"), coupon.getStatus()));
        if (body.get("jumpAppId") != null) coupon.setJumpAppId(str(body.get("jumpAppId"), ""));
        if (body.get("jumpPath") != null) coupon.setJumpPath(str(body.get("jumpPath"), ""));
        if (body.get("claimRadiusM") != null) coupon.setClaimRadiusM(intVal(body.get("claimRadiusM"), coupon.getClaimRadiusM() == null ? 1000 : coupon.getClaimRadiusM()));
        if (coupon.getTitle() == null || coupon.getTitle().isBlank()) throw new BizException("请填写券标题");
        if (coupon.getTotal() == null || coupon.getTotal() < 1) throw new BizException("发行数量至少为 1");
        if (id == null) couponMapper.insert(coupon); else couponMapper.updateById(coupon);
        return toView(coupon);
    }

    @Transactional
    public Map<String, Object> setStatus(Long userId, Long id, String status) {
        Merchant merchant = requireMerchant(requireUser(userId));
        CouponTemplate coupon = couponMapper.selectById(id);
        if (coupon == null || !merchant.getId().equals(coupon.getMerchantId())) throw new BizException(404, "优惠券不存在或不属于当前商家");
        coupon.setStatus("ACTIVE".equalsIgnoreCase(status) ? "ACTIVE" : "OFFLINE");
        couponMapper.updateById(coupon);
        return toView(coupon);
    }

    public List<Map<String, Object>> settlements(Long userId) {
        Merchant merchant = requireMerchant(requireUser(userId));
        List<Settlement> list = settlementMapper.selectList(new LambdaQueryWrapper<Settlement>()
                .eq(Settlement::getMerchantId, merchant.getId()).orderByDesc(Settlement::getCreatedAt));
        List<Map<String, Object>> out = new ArrayList<>();
        for (Settlement s : list) {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("id", s.getId());
            m.put("periodStart", s.getPeriodStart());
            m.put("periodEnd", s.getPeriodEnd());
            m.put("orderCount", s.getOrderCount());
            m.put("totalAmount", s.getTotalAmount());
            m.put("commissionAmount", s.getCommissionAmount());
            m.put("status", s.getStatus());
            m.put("createdAt", s.getCreatedAt());
            m.put("paidAt", s.getPaidAt());
            out.add(m);
        }
        return out;
    }

    private List<CouponTemplate> couponsRaw(Long merchantId) {
        return couponMapper.selectList(new LambdaQueryWrapper<CouponTemplate>()
                .eq(CouponTemplate::getMerchantId, merchantId).orderByDesc(CouponTemplate::getCreatedAt));
    }

    private AppUser requireUser(Long userId) {
        AppUser user = userMapper.selectById(userId);
        if (user == null) throw new BizException(401, "请先登录");
        return user;
    }

    private Merchant requireMerchant(AppUser user) {
        if (!"MERCHANT".equalsIgnoreCase(user.getRole()) || user.getMerchantId() == null) {
            throw new BizException(403, "当前账号未绑定商家");
        }
        Merchant merchant = merchantMapper.selectById(user.getMerchantId());
        if (merchant == null) throw new BizException(404, "商家不存在");
        return merchant;
    }

    private Map<String, Object> toView(CouponTemplate c) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", c.getId());
        m.put("merchantId", c.getMerchantId());
        m.put("title", c.getTitle());
        m.put("discountDesc", c.getDiscountDesc());
        m.put("total", c.getTotal());
        m.put("claimed", c.getClaimed());
        m.put("usedCount", c.getUsedCount());
        m.put("remaining", Math.max(0, (c.getTotal() == null ? 0 : c.getTotal()) - (c.getClaimed() == null ? 0 : c.getClaimed())));
        m.put("expireAt", c.getExpireAt());
        m.put("commissionRate", c.getCommissionRate());
        m.put("status", c.getStatus());
        m.put("jumpAppId", c.getJumpAppId());
        m.put("jumpPath", c.getJumpPath());
        m.put("claimRadiusM", c.getClaimRadiusM());
        m.put("createdAt", c.getCreatedAt());
        return m;
    }

    private String str(Object v, String def) { return v == null ? def : String.valueOf(v); }
    private Integer intVal(Object v, Integer def) { try { return Integer.valueOf(String.valueOf(v)); } catch (Exception e) { return def; } }
    private LocalDateTime timeVal(Object v, LocalDateTime def) {
        if (v == null) return def;
        String value = String.valueOf(v).trim();
        for (String pattern : new String[]{"yyyy-MM-dd HH:mm:ss", "yyyy-MM-dd'T'HH:mm", "yyyy-MM-dd"}) {
            try { return pattern.equals("yyyy-MM-dd") ? LocalDate.parse(value).atStartOfDay() : LocalDateTime.parse(value, DateTimeFormatter.ofPattern(pattern)); }
            catch (Exception ignored) { }
        }
        return def;
    }
}
