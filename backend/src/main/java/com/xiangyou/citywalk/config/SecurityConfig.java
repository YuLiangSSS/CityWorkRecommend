package com.xiangyou.citywalk.config;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.xiangyou.citywalk.common.ApiResponse;
import com.xiangyou.citywalk.security.JwtAuthFilter;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.security.config.annotation.method.configuration.EnableGlobalMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.factory.PasswordEncoderFactories;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import javax.servlet.http.HttpServletResponse;
import java.util.Arrays;
import java.util.Collections;

@Configuration
@RequiredArgsConstructor
@EnableGlobalMethodSecurity(prePostEnabled = true)
public class SecurityConfig {

    private final JwtAuthFilter jwtAuthFilter;
    private final ObjectMapper objectMapper;

    @Value("${app.cors.allowed-origins}")
    private String allowedOrigins;

    @Bean
    public SecurityFilterChain filterChain(HttpSecurity http) throws Exception {
        http.cors().and().csrf().disable()
                .sessionManagement().sessionCreationPolicy(SessionCreationPolicy.STATELESS)
                .and()
                .authorizeRequests()
                .antMatchers(HttpMethod.OPTIONS, "/**").permitAll()
                .antMatchers("/api/auth/wechat-login", "/api/auth/dev-login", "/api/auth/admin-login", "/api/auth/logout",
                        "/api/meta/**", "/assets/**", "/covers/**", "/textures/**", "/uploads/**", "/favicon.ico",
                        "/ws/**", "/h2-console/**", "/error").permitAll()
                .antMatchers("/", "/index.html", "/favicon.svg", "/login", "/routes/**", "/teams/**", "/community/**",
                        "/footprints", "/checkin/**", "/profile", "/coupons", "/membership", "/admin/**", "/merchant/**").permitAll()
                .antMatchers(HttpMethod.GET, "/api/routes/favorites", "/api/teams/mine").authenticated()
                .antMatchers(HttpMethod.GET,
                        "/api/routes/recommend", "/api/routes/hot", "/api/routes/search", "/api/routes/*",
                        "/api/routes/*/share-poster", "/api/posts", "/api/posts/*", "/api/posts/*/comments",
                        "/api/topics/**", "/api/teams", "/api/teams/*", "/api/merchants",
                        "/api/coupons/nearby", "/api/membership/plans").permitAll()
                .antMatchers("/api/admin/**").hasAnyRole("ADMIN", "OPERATOR", "AUDITOR")
                .antMatchers("/api/merchant/**").hasRole("MERCHANT")
                .anyRequest().authenticated()
                .and()
                .exceptionHandling()
                .authenticationEntryPoint((request, response, ex) -> writeJson(response, 401, "请先登录"))
                .accessDeniedHandler((request, response, ex) -> writeJson(response, 403, "没有操作权限"))
                .and()
                .headers().frameOptions().sameOrigin();

        http.addFilterBefore(jwtAuthFilter, UsernamePasswordAuthenticationFilter.class);
        return http.build();
    }

    private void writeJson(HttpServletResponse response, int code, String message) throws java.io.IOException {
        response.setCharacterEncoding("UTF-8");
        response.setContentType(MediaType.APPLICATION_JSON_VALUE);
        response.setStatus(code);
        objectMapper.writeValue(response.getWriter(), ApiResponse.fail(code, message));
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        return PasswordEncoderFactories.createDelegatingPasswordEncoder();
    }

    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration config = new CorsConfiguration();
        config.setAllowedOrigins(Arrays.asList(allowedOrigins.split(",")));
        config.setAllowedMethods(Collections.singletonList("*"));
        config.setAllowedHeaders(Collections.singletonList("*"));
        config.setExposedHeaders(Collections.singletonList("Authorization"));
        config.setAllowCredentials(true);
        config.setMaxAge(3600L);
        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", config);
        return source;
    }
}
