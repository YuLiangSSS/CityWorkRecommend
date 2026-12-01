from pathlib import Path

base = Path(r"D:\Project\citywalk-recommend\backend\src\main\java\com\xiangyou\citywalk\entity")
base.mkdir(parents=True, exist_ok=True)

entities = {
    "AppUser": ("app_user", [
        ("Long", "id", None), ("String", "openid", None), ("String", "unionid", None),
        ("String", "username", None), ("String", "password", None), ("String", "nickname", None),
        ("String", "avatar", None), ("String", "phone", None), ("String", "realName", None),
        ("String", "idCardMasked", None), ("Boolean", "verified", None), ("String", "role", None),
        ("Integer", "creditScore", None), ("Integer", "creditFrozen", None), ("Integer", "vipLevel", None),
        ("LocalDateTime", "vipExpireAt", None), ("String", "city", None), ("String", "bio", None),
        ("String", "status", None), ("LocalDateTime", "lastLoginAt", None),
        ("LocalDateTime", "createdAt", None), ("LocalDateTime", "updatedAt", None),
    ]),
    "UserInterest": ("user_interest", [
        ("Long", "id", None), ("Long", "userId", None), ("String", "tag", None), ("LocalDateTime", "createdAt", None),
    ]),
    "Route": ("cw_route", [
        ("Long", "id", None), ("String", "title", None), ("String", "subtitle", None), ("String", "coverUrl", None),
        ("String", "city", None), ("String", "description", None), ("Integer", "durationMin", None),
        ("BigDecimal", "distanceKm", None), ("String", "difficulty", None), ("Integer", "calories", None),
        ("String", "tags", None), ("String", "status", None), ("Boolean", "official", None),
        ("Long", "creatorId", None), ("Integer", "viewCount", None), ("Integer", "favoriteCount", None),
        ("Integer", "checkinCount", None), ("Double", "hotScore", None),
        ("LocalDateTime", "createdAt", None), ("LocalDateTime", "updatedAt", None),
    ]),
    "RouteSpot": ("route_spot", [
        ("Long", "id", None), ("Long", "routeId", None), ("Integer", "seqNo", None), ("String", "name", None),
        ("String", "address", None), ("Double", "lat", None), ("Double", "lng", None),
        ("String", "description", None), ("String", "imageUrl", None),
    ]),
    "UserFavorite": ("user_favorite", [
        ("Long", "id", None), ("Long", "userId", None), ("Long", "routeId", None), ("LocalDateTime", "createdAt", None),
    ]),
    "Team": ("team", [
        ("Long", "id", None), ("Long", "routeId", None), ("Long", "leaderId", None), ("String", "title", None),
        ("String", "city", None), ("String", "meetingPoint", None), ("Double", "meetingLat", None),
        ("Double", "meetingLng", None), ("LocalDateTime", "startTime", None), ("Integer", "maxMembers", None),
        ("Integer", "currentMembers", None), ("String", "status", None), ("Integer", "depositCredit", None),
        ("String", "description", None), ("LocalDateTime", "createdAt", None), ("LocalDateTime", "updatedAt", None),
    ]),
    "TeamMember": ("team_member", [
        ("Long", "id", None), ("Long", "teamId", None), ("Long", "userId", None), ("String", "role", None),
        ("String", "status", None), ("String", "message", None), ("Integer", "depositFrozen", None),
        ("LocalDateTime", "joinedAt", None), ("LocalDateTime", "reviewedAt", None),
    ]),
    "ChatMessage": ("chat_message", [
        ("Long", "id", None), ("Long", "teamId", None), ("Long", "senderId", None), ("String", "senderName", None),
        ("String", "type", None), ("String", "content", None), ("LocalDateTime", "createdAt", None),
    ]),
    "Checkin": ("checkin", [
        ("Long", "id", None), ("Long", "userId", None), ("Long", "routeId", None), ("Long", "spotId", None),
        ("Long", "teamId", None), ("Double", "lat", None), ("Double", "lng", None), ("Double", "distanceM", None),
        ("Double", "accuracy", None), ("String", "status", None), ("LocalDateTime", "createdAt", None),
    ]),
    "Post": ("post", [
        ("Long", "id", None), ("Long", "userId", None), ("Long", "routeId", None), ("String", "content", None),
        ("String", "images", None), ("String", "topic", None), ("String", "status", None),
        ("String", "auditReason", None), ("Integer", "likeCount", None), ("Integer", "commentCount", None),
        ("Integer", "repostCount", None), ("LocalDateTime", "createdAt", None),
    ]),
    "PostLike": ("post_like", [
        ("Long", "id", None), ("Long", "postId", None), ("Long", "userId", None), ("LocalDateTime", "createdAt", None),
    ]),
    "PostComment": ("post_comment", [
        ("Long", "id", None), ("Long", "postId", None), ("Long", "userId", None), ("Long", "parentId", None),
        ("String", "content", None), ("String", "status", None), ("LocalDateTime", "createdAt", None),
    ]),
    "Report": ("report", [
        ("Long", "id", None), ("Long", "reporterId", None), ("String", "targetType", None), ("Long", "targetId", None),
        ("String", "reason", None), ("String", "detail", None), ("String", "status", None),
        ("String", "result", None), ("Long", "handledBy", None), ("LocalDateTime", "createdAt", None),
        ("LocalDateTime", "handledAt", None),
    ]),
    "Notification": ("notification", [
        ("Long", "id", None), ("Long", "userId", None), ("String", "type", None), ("String", "title", None),
        ("String", "content", None), ("Boolean", "readFlag", None), ("LocalDateTime", "createdAt", None),
    ]),
    "Merchant": ("merchant", [
        ("Long", "id", None), ("String", "name", None), ("String", "category", None), ("String", "contact", None),
        ("String", "phone", None), ("String", "address", None), ("Double", "lat", None), ("Double", "lng", None),
        ("String", "description", None), ("String", "status", None), ("LocalDateTime", "createdAt", None),
    ]),
    "CouponTemplate": ("coupon_template", [
        ("Long", "id", None), ("Long", "merchantId", None), ("String", "title", None), ("String", "discountDesc", None),
        ("Integer", "total", None), ("Integer", "claimed", None), ("Integer", "usedCount", None),
        ("LocalDateTime", "expireAt", None), ("BigDecimal", "commissionRate", None), ("String", "status", None),
        ("LocalDateTime", "createdAt", None),
    ]),
    "UserCoupon": ("user_coupon", [
        ("Long", "id", None), ("Long", "userId", None), ("Long", "couponId", None), ("String", "code", None),
        ("String", "status", None), ("LocalDateTime", "claimedAt", None), ("LocalDateTime", "usedAt", None),
    ]),
    "CreditLog": ("credit_log", [
        ("Long", "id", None), ("Long", "userId", None), ("Integer", "delta", None), ("Integer", "balance", None),
        ("String", "type", None), ("String", "reason", None), ("LocalDateTime", "createdAt", None),
    ]),
    "Settlement": ("settlement", [
        ("Long", "id", None), ("Long", "merchantId", None), ("LocalDateTime", "periodStart", None),
        ("LocalDateTime", "periodEnd", None), ("Integer", "orderCount", None), ("BigDecimal", "totalAmount", None),
        ("BigDecimal", "commissionAmount", None), ("String", "status", None), ("LocalDateTime", "createdAt", None),
        ("LocalDateTime", "paidAt", None),
    ]),
    "SysConfig": ("sys_config", [
        ("Long", "id", None), ("String", "configKey", None), ("String", "configValue", None),
        ("String", "description", None), ("LocalDateTime", "updatedAt", None),
    ]),
    "UserRouteBehavior": ("user_route_behavior", [
        ("Long", "id", None), ("Long", "userId", None), ("Long", "routeId", None), ("String", "type", None),
        ("Double", "weight", None), ("LocalDateTime", "createdAt", None),
    ]),
    "TeamReview": ("team_review", [
        ("Long", "id", None), ("Long", "teamId", None), ("Long", "reviewerId", None),
        ("Long", "targetUserId", None), ("Integer", "rating", None), ("String", "content", None),
        ("LocalDateTime", "createdAt", None),
    ]),
    "AuditLog": ("audit_log", [
        ("Long", "id", None), ("Long", "adminId", None), ("String", "action", None), ("String", "targetType", None),
        ("Long", "targetId", None), ("String", "detail", None), ("LocalDateTime", "createdAt", None),
    ]),
    "VipOrder": ("vip_order", [
        ("Long", "id", None), ("Long", "userId", None), ("String", "planId", None), ("BigDecimal", "amount", None),
        ("String", "status", None), ("LocalDateTime", "createdAt", None),
    ]),
}

for name, (table, fields) in entities.items():
    lines = [
        "package com.xiangyou.citywalk.entity;",
        "",
        "import com.baomidou.mybatisplus.annotation.IdType;",
        "import com.baomidou.mybatisplus.annotation.TableId;",
        "import com.baomidou.mybatisplus.annotation.TableName;",
        "import lombok.Data;",
        "",
        "import java.math.BigDecimal;",
        "import java.time.LocalDateTime;",
        "",
        "@Data",
        f'@TableName("{table}")',
        f"public class {name} {{",
    ]
    for typ, field, _ in fields:
        if field == "id":
            lines.append("    @TableId(type = IdType.AUTO)")
        lines.append(f"    private {typ} {field};")
    lines.append("}")
    lines.append("")
    (base / f"{name}.java").write_text("\n".join(lines), encoding="utf-8")

mapper = Path(r"D:\Project\citywalk-recommend\backend\src\main\java\com\xiangyou\citywalk\mapper")
mapper.mkdir(parents=True, exist_ok=True)
for name in entities:
    text = f"""package com.xiangyou.citywalk.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.xiangyou.citywalk.entity.{name};

public interface {name}Mapper extends BaseMapper<{name}> {{
}}
"""
    (mapper / f"{name}Mapper.java").write_text(text, encoding="utf-8")

print(f"generated {len(entities)} entities and mappers")
