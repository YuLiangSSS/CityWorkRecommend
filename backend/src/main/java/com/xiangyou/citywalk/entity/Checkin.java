package com.xiangyou.citywalk.entity;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data
@TableName("checkin")
public class Checkin {
    @TableId(type = IdType.AUTO)
    private Long id;
    private Long userId;
    private Long routeId;
    private Long spotId;
    private Long teamId;
    private Double lat;
    private Double lng;
    private Double distanceM;
    private Double accuracy;
    private String status;
    private LocalDateTime createdAt;
}
