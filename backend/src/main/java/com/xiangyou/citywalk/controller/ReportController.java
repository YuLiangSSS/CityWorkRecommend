package com.xiangyou.citywalk.controller;

import com.xiangyou.citywalk.common.ApiResponse;
import com.xiangyou.citywalk.entity.Report;
import com.xiangyou.citywalk.security.LoginUser;
import com.xiangyou.citywalk.service.ReportService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/reports")
@RequiredArgsConstructor
public class ReportController {

    private final ReportService reportService;

    @PostMapping
    public ApiResponse<Report> create(@AuthenticationPrincipal LoginUser user,
                                      @RequestBody Map<String, Object> body) {
        return ApiResponse.ok(reportService.create(user.getId(), body));
    }
}
