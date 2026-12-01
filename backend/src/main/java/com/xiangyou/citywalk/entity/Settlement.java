package com.xiangyou.citywalk.entity;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data
@TableName("settlement")
public class Settlement {
    @TableId(type = IdType.AUTO)
    private Long id;
    private Long merchantId;
    private LocalDateTime periodStart;
    private LocalDateTime periodEnd;
    private Integer orderCount;
    private BigDecimal totalAmount;
    private BigDecimal commissionAmount;
    private String status;
    private LocalDateTime createdAt;
    private LocalDateTime paidAt;
}
