package com.xiangyou.citywalk.util;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

class DistanceUtilTest {

    @Test
    void calculatesKnownDistance() {
        double meters = DistanceUtil.meters(30.25920, 120.14830, 30.25810, 120.14420);
        assertTrue(meters > 350 && meters < 500, "distance should be around 400m, was " + meters);
    }

    @Test
    void detectsFenceBoundary() {
        assertTrue(DistanceUtil.meters(30.25920, 120.14830, 30.25925, 120.14834) < 50);
        assertTrue(DistanceUtil.meters(30.25920, 120.14830, 30.26020, 120.14830) > 50);
    }
}
