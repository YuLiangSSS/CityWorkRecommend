package com.xiangyou.citywalk.entity;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data
@TableName("coupon_template")
public class CouponTemplate {
    @TableId(type = IdType.AUTO)
    private Long id;
    private Long merchantId;
    private String title;
    private String discountDesc;
    private Integer total;
    private Integer claimed;
    private Integer usedCount;
    private LocalDateTime expireAt;
    private BigDecimal commissionRate;
    private String status;
    private String jumpAppId;
    private String jumpPath;
    private Integer claimRadiusM;
    private LocalDateTime createdAt;
}
