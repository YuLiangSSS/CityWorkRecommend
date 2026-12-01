package com.xiangyou.citywalk.entity;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data
@TableName("route_spot")
public class RouteSpot {
    @TableId(type = IdType.AUTO)
    private Long id;
    private Long routeId;
    private Integer seqNo;
    private String name;
    private String address;
    private Double lat;
    private Double lng;
    private String description;
    private String imageUrl;
}
