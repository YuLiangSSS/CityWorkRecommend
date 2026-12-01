<script setup>
import { computed } from 'vue'
import BaseChart from './BaseChart.vue'
import EmptyState from './EmptyState.vue'
import { formatDistance, formatDuration } from '@/utils/format'

const props = defineProps({
  spots: { type: Array, default: () => [] },
  route: { type: Object, default: () => ({}) },
  height: { type: [String, Number], default: 390 }
})

const option = computed(() => {
  const points = [...props.spots].sort((a, b) => a.order - b.order)
  const lngs = points.map((point) => point.lng)
  const lats = points.map((point) => point.lat)
  const minLng = Math.min(...lngs)
  const maxLng = Math.max(...lngs)
  const minLat = Math.min(...lats)
  const maxLat = Math.max(...lats)
  const lngPad = Math.max(0.003, (maxLng - minLng) * 0.25)
  const latPad = Math.max(0.002, (maxLat - minLat) * 0.28)

  return {
    animationDuration: 1000,
    animationEasing: 'cubicOut',
    grid: { left: 28, right: 28, top: 38, bottom: 28 },
    tooltip: {
      trigger: 'item',
      backgroundColor: 'rgba(255,253,247,0.96)',
      borderColor: '#e5dfd1',
      textStyle: { color: '#21322b', fontSize: 12 },
      extraCssText: 'box-shadow: 0 12px 30px rgba(30,54,43,.12);border-radius:10px;',
      formatter: (params) => {
        const item = points[params.dataIndex]
        return `<div style="font-weight:700;margin-bottom:3px">${item.order}. ${item.name}</div><div style="color:#7d877f;max-width:220px;line-height:1.6">${item.description || ''}</div>`
      }
    },
    xAxis: {
      type: 'value',
      min: minLng - lngPad,
      max: maxLng + lngPad,
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel: { show: false },
      splitLine: { lineStyle: { color: 'rgba(31,78,61,.08)', type: 'dashed' } }
    },
    yAxis: {
      type: 'value',
      min: minLat - latPad,
      max: maxLat + latPad,
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel: { show: false },
      splitLine: { lineStyle: { color: 'rgba(31,78,61,.08)', type: 'dashed' } }
    },
    series: [
      {
        type: 'line',
        data: points.map((point) => [point.lng, point.lat]),
        smooth: 0.45,
        symbol: 'none',
        lineStyle: { color: '#1F4E3D', width: 2.5, opacity: 0.62 },
        z: 1
      },
      {
        type: 'scatter',
        data: points.map((point) => [point.lng, point.lat]),
        symbolSize: 22,
        itemStyle: {
          color: '#1F4E3D',
          borderColor: '#F7F3E8',
          borderWidth: 4,
          shadowColor: 'rgba(31,78,61,.18)',
          shadowBlur: 12
        },
        label: {
          show: true,
          formatter: (params) => `${points[params.dataIndex].order}`,
          color: '#F7F3E8',
          fontSize: 10,
          fontWeight: 'bold',
          position: 'inside'
        },
        emphasis: {
          scale: 1.25,
          itemStyle: { color: '#E66A3C' }
        },
        z: 3
      }
    ]
  }
})
</script>

<template>
  <div class="route-map">
    <template v-if="spots?.length">
      <div class="route-map__bg">
        <svg viewBox="0 0 600 300" preserveAspectRatio="none" aria-hidden="true">
          <path d="M-20 260C80 210 140 220 210 180s130-90 220-84 140-2 210-30" fill="none" stroke="rgba(31,78,61,.12)" stroke-width="1" />
          <path d="M40 300c52-82 138-86 204-47s142 38 206-27 92-86 170-102" fill="none" stroke="rgba(31,78,61,.09)" stroke-width="1" stroke-dasharray="5 9" />
          <circle cx="86" cy="95" r="3" fill="rgba(230,106,60,.45)" />
          <circle cx="510" cy="70" r="2" fill="rgba(31,78,61,.25)" />
        </svg>
      </div>
      <BaseChart :option="option" :height="height" />
      <div class="route-map__topline">
        <span class="route-map__badge"><i></i>路线示意 · 非比例地图</span>
        <span v-if="route.distance" class="route-map__stats">
          {{ formatDistance(route.distance) }} · {{ formatDuration(route.duration) }}
        </span>
      </div>
      <div class="route-map__legend">
        <span><i class="route-map__legend-dot"></i>途经点</span>
        <span>共 {{ spots.length }} 站</span>
      </div>
    </template>
    <EmptyState
      v-else
      title="暂无途经点"
      description="这条路线还没有绘制完整的漫步轨迹。"
      icon="empty"
      compact
    />
  </div>
</template>

<style scoped>
.route-map {
  position: relative;
  overflow: hidden;
  border: 1px solid var(--line);
  border-radius: var(--radius-md);
  background:
    radial-gradient(circle at 15% 15%, rgba(201, 167, 93, 0.1), transparent 28%),
    linear-gradient(140deg, #f2ede1, #eef2e8 60%, #f5efe3);
}

.route-map__bg {
  position: absolute;
  inset: 0;
  opacity: 0.8;
  pointer-events: none;
}

.route-map__bg svg {
  width: 100%;
  height: 100%;
}

.route-map__topline {
  position: absolute;
  top: 14px;
  right: 15px;
  left: 15px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  pointer-events: none;
}

.route-map__badge {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 5px 9px;
  border-radius: 999px;
  background: rgba(255, 253, 247, 0.7);
  color: var(--forest);
  font-size: 9px;
  font-weight: 600;
  backdrop-filter: blur(6px);
}

.route-map__badge i {
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: var(--terracotta);
}

.route-map__stats {
  color: var(--forest-3);
  font-size: 10px;
  font-weight: 650;
}

.route-map__legend {
  position: absolute;
  right: 16px;
  bottom: 13px;
  display: flex;
  gap: 13px;
  color: var(--muted);
  font-size: 9px;
}

.route-map__legend span {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.route-map__legend-dot {
  width: 7px;
  height: 7px;
  border: 2px solid var(--forest);
  border-radius: 50%;
  background: var(--ivory);
}
</style>
