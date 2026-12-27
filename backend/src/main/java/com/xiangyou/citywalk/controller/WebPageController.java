package com.xiangyou.citywalk.controller;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;

/**
 * 把前端 SPA（frontend/dist，构建后复制到 static/）托管在同一个云托管域名下。
 * 直接访问 /、/admin/login、/merchant/login 等前端路由时转发 index.html，由 Vue Router 接管。
 */
@Controller
public class WebPageController {

    @GetMapping({"/", "/login", "/routes", "/routes/**", "/teams", "/teams/**", "/community",
            "/community/**", "/footprints", "/checkin/**", "/profile", "/coupons", "/membership",
            "/admin", "/admin/**", "/merchant", "/merchant/**"})
    public String index() {
        return "forward:/index.html";
    }
}
