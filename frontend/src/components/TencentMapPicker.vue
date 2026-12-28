<script setup>
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import request from '@/api/request'

const props = defineProps({
  spots: { type: Array, default: () => [] },
  height: { type: [Number, String], default: 300 }
})
const emit = defineEmits(['pick'])

const container = ref(null)
const mapReady = ref(false)
const message = ref('正在加载腾讯地图…')
let mapInstance = null
let markerLayer = null
let mapMarkers = []
let mapApi = ''
let scriptPromise = null

function loadScript(key) {
  if (window.TMap || (window.qq && window.qq.maps)) return Promise.resolve()
  if (scriptPromise) return scriptPromise
  scriptPromise = new Promise((resolve, reject) => {
    const script = document.createElement('script')
    script.src = `https://map.qq.com/api/gljs?v=1.exp&key=${encodeURIComponent(key)}`
    script.async = true
    script.onload = () => resolve()
    script.onerror = () => reject(new Error('腾讯地图脚本加载失败'))
    document.head.appendChild(script)
  })
  return scriptPromise
}

function clearMarkers() {
  if (mapApi === 'tmap' && markerLayer) {
    try { markerLayer.setGeometries([]) } catch (e) {}
    return
  }
  mapMarkers.forEach((marker) => { try { marker.setMap(null) } catch (e) {} })
  mapMarkers = []
}

function renderMarkers() {
  if (!mapInstance) return
  const valid = (props.spots || []).filter((s) => s.lat !== '' && s.lng !== '' && Number.isFinite(Number(s.lat)) && Number.isFinite(Number(s.lng)))
  if (mapApi === 'tmap' && markerLayer && window.TMap) {
    try {
      markerLayer.setGeometries(valid.map((spot, index) => ({
        id: String(index),
        position: new window.TMap.LatLng(Number(spot.lat), Number(spot.lng)),
        properties: { title: `${index + 1}. ${spot.name || '打卡点'}` }
      })))
    } catch (e) {}
  } else if (mapApi === 'qq' && window.qq && window.qq.maps) {
    mapMarkers.forEach((marker) => { try { marker.setMap(null) } catch (e) {} })
    mapMarkers = []
    valid.forEach((spot) => {
      try {
        mapMarkers.push(new window.qq.maps.Marker({ position: new window.qq.maps.LatLng(Number(spot.lat), Number(spot.lng)), map: mapInstance, title: spot.name }))
      } catch (e) {}
    })
  }
  if (valid.length) {
    try {
      const p = valid[0]
      mapInstance.setCenter(mapApi === 'tmap' ? new window.TMap.LatLng(Number(p.lat), Number(p.lng)) : new window.qq.maps.LatLng(Number(p.lat), Number(p.lng)))
    } catch (e) {}
  }
}

async function initMap() {
  if (!container.value) return
  try {
    const info = await request.get('/meta/app')
    if (!info || !info.mapKey) {
      message.value = '未配置腾讯地图 Key（app.tencent.map-key）。仍可在下方手动填写经纬度。'
      return
    }
    await loadScript(info.mapKey)
    await nextTick()
    const centerSpot = (props.spots || []).find((s) => s.lat && s.lng)
    const lat0 = Number(centerSpot?.lat) || 30.25
    const lng0 = Number(centerSpot?.lng) || 120.15
    const onPick = (event) => {
      const latLng = event && event.latLng
      if (!latLng) return
      const lat = typeof latLng.getLat === 'function' ? latLng.getLat() : (latLng.lat ?? latLng.getLatitude?.())
      const lng = typeof latLng.getLng === 'function' ? latLng.getLng() : (latLng.lng ?? latLng.getLongitude?.())
      if (lat == null || lng == null) return
      emit('pick', { lat: Number(Number(lat).toFixed(6)), lng: Number(Number(lng).toFixed(6)) })
    }

    if (window.TMap && window.TMap.Map) {
      mapApi = 'tmap'
      mapInstance = new window.TMap.Map(container.value, { center: new window.TMap.LatLng(lat0, lng0), zoom: 13 })
      markerLayer = new window.TMap.MultiMarker({ map: mapInstance, geometries: [], styles: {} })
      if (typeof mapInstance.on === 'function') mapInstance.on('click', onPick)
      else if (window.TMap.event && window.TMap.event.addListener) window.TMap.event.addListener(mapInstance, 'click', onPick)
    } else if (window.qq && window.qq.maps) {
      mapApi = 'qq'
      mapInstance = new window.qq.maps.Map(container.value, { center: new window.qq.maps.LatLng(lat0, lng0), zoom: 13 })
      if (window.qq.maps.event && window.qq.maps.event.addListener) window.qq.maps.event.addListener(mapInstance, 'click', onPick)
      else if (mapInstance.addListener) mapInstance.addListener('click', onPick)
    } else {
      throw new Error('腾讯地图 API 不可用')
    }
    mapReady.value = true
    message.value = '点击地图任意位置，追加一个打卡点。'
    renderMarkers()
  } catch (error) {
    message.value = `腾讯地图加载失败：${error.message || '请检查 Key 与域名白名单'}。仍可手动填写经纬度。`
  }
}

function reloadMap() {
  scriptPromise = null
  mapReady.value = false
  message.value = '正在重新加载腾讯地图…'
  initMap()
}

watch(() => props.spots, () => renderMarkers(), { deep: true })
onMounted(initMap)
onBeforeUnmount(() => { clearMarkers(); mapInstance = null; markerLayer = null })
</script>

<template>
  <div class="tencent-map-picker">
    <div class="tencent-map-picker__head">
      <div><strong>腾讯地图选点</strong><span>{{ message }}</span></div>
      <button type="button" @click="reloadMap">重新加载地图</button>
    </div>
    <div ref="container" class="tencent-map-picker__canvas" :style="{ height: typeof height === 'number' ? `${height}px` : height }"></div>
  </div>
</template>

<style scoped>
.tencent-map-picker { border: 1px solid #ddd6c8; border-radius: 10px; overflow: hidden; background: #faf7ef; }
.tencent-map-picker__head { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 8px 12px; border-bottom: 1px solid #eee8dc; }
.tencent-map-picker__head div { display: flex; flex-direction: column; }
.tencent-map-picker__head strong { font-size: 12px; color: #21322b; }
.tencent-map-picker__head span { font-size: 11px; color: #677168; }
.tencent-map-picker__head button { padding: 4px 8px; border: 1px solid #d2c8b5; border-radius: 6px; background: #fffdf7; font-size: 11px; cursor: pointer; }
.tencent-map-picker__canvas { width: 100%; background: #e8eee8; }
</style>
