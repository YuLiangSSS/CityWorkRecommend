<script setup>
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import * as echarts from 'echarts'

const props = defineProps({
  option: { type: Object, required: true },
  height: { type: [String, Number], default: 320 },
  autoresize: { type: Boolean, default: true }
})

const chartRef = ref(null)
let chart = null
let observer = null

function render() {
  if (!chart) return
  chart.setOption(props.option, true)
}

onMounted(() => {
  if (!chartRef.value) return
  chart = echarts.init(chartRef.value)
  render()
  if (props.autoresize) {
    observer = new ResizeObserver(() => chart?.resize())
    observer.observe(chartRef.value)
  }
  window.addEventListener('resize', resize)
})

function resize() {
  chart?.resize()
}

watch(
  () => props.option,
  () => render(),
  { deep: true }
)

onBeforeUnmount(() => {
  observer?.disconnect()
  window.removeEventListener('resize', resize)
  chart?.dispose()
  chart = null
})
</script>

<template>
  <div ref="chartRef" class="base-chart" :style="{ height: typeof height === 'number' ? `${height}px` : height }"></div>
</template>

<style scoped>
.base-chart {
  width: 100%;
  min-height: 220px;
}
</style>
