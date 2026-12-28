<script setup>
import { onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { customRoutesApi } from '@/api/customRoutes'
import { uploadApi } from '@/api/upload'
import TencentMapPicker from '@/components/TencentMapPicker.vue'

const router = useRouter()
const loading = ref(true)
const submitting = ref(false)
const quota = ref({ isVip: false, monthlyQuota: 3, used: 0, remaining: 0 })
const mine = ref([])
const difficultyOptions = ['轻松', '适中', '进阶']

const blankSpot = () => ({ name: '', address: '', lat: '', lng: '', description: '' })
const form = reactive({ title: '', subtitle: '', city: '', description: '', difficulty: '轻松', distanceKm: '', durationMin: 90, calories: 200, tags: '', coverUrl: '', spots: [blankSpot(), blankSpot()] })

function resetForm() {
  Object.assign(form, { title: '', subtitle: '', city: '', description: '', difficulty: '轻松', distanceKm: '', durationMin: 90, calories: 200, tags: '', coverUrl: '', spots: [blankSpot(), blankSpot()] })
}

async function load() {
  loading.value = true
  try {
    const [q, m] = await Promise.all([customRoutesApi.quota(), customRoutesApi.mine()])
    quota.value = q || quota.value
    mine.value = m || []
  } catch (error) {
    ElMessage.error(error.message || '自定义路线信息加载失败')
  } finally {
    loading.value = false
  }
}

function addSpot() { form.spots.push(blankSpot()) }
function removeSpot(i) { if (form.spots.length > 2) form.spots.splice(i, 1) }
function onMapPick(point) { form.spots.push({ ...blankSpot(), lat: point.lat, lng: point.lng }); ElMessage.success('已在地图上添加打卡点，请补充名称') }

function chooseCover(event) {
  const file = event.target.files?.[0]
  if (!file) return
  uploadApi.upload(file).then((url) => { form.coverUrl = url; ElMessage.success('封面上传成功') }).catch((e) => ElMessage.error(e.message || '上传失败'))
}

function payload() {
  return {
    ...form,
    distanceKm: form.distanceKm === '' ? undefined : Number(form.distanceKm),
    durationMin: Number(form.durationMin) || 90,
    calories: Number(form.calories) || 200,
    spots: form.spots.map((s) => ({ ...s, lat: Number(s.lat), lng: Number(s.lng) }))
  }
}

async function submit() {
  if (form.title.trim().length < 2) return ElMessage.warning('请填写路线标题')
  if (!form.city.trim()) return ElMessage.warning('请填写城市')
  if (form.description.trim().length < 10) return ElMessage.warning('请填写不少于 10 字的路线介绍')
  if (form.spots.length < 2 || form.spots.some((s) => !s.name || s.lat === '' || s.lng === '')) return ElMessage.warning('请至少用腾讯地图选择 2 个打卡点')
  submitting.value = true
  try {
    const res = await customRoutesApi.submit(payload())
    if (res.status === 'REJECTED') ElMessage.warning(`系统自动审核未通过：${res.auditReason}。本次次数已自动返还`)
    else { ElMessage.success(res.message || '已提交，等待管理员复核'); resetForm() }
    await load()
  } catch (error) {
    ElMessage.error(error.message || '提交失败')
  } finally {
    submitting.value = false
  }
}

const statusText = (s) => ({ PENDING: '待审核', PUBLISHED: '已通过', REJECTED: '已驳回', OFFLINE: '已下架' }[s] || s)
onMounted(load)
</script>

<template>
  <div class="custom-route-view">
    <section class="custom-route-view__hero">
      <span class="eyebrow">VIP CUSTOM ROUTES</span>
      <h1 class="display-title">把想走的路，<em>自己画出来。</em></h1>
      <p>巷游 VIP 专属：自己规划路线、上传配图，用腾讯地图挑选多个打卡节点，提交后由平台审核。</p>
      <div class="custom-route-view__quota"><strong>{{ quota.remaining }}</strong> / {{ quota.monthlyQuota }} 次 · 本月剩余</div>
    </section>

    <div v-if="loading" class="custom-route-view__loading">加载中…</div>
    <div v-else-if="!quota.isVip" class="custom-route-view__locked">
      <h2>自定义路线是巷游 VIP 会员专属</h2>
      <p>开通后每月可提交 3 条自定义路线，自动预检通过进入后台复核。</p>
      <button class="btn btn--accent" @click="router.push('/membership')">去开通 VIP</button>
    </div>

    <template v-else>
      <section class="custom-route-card">
        <h2>01 · 基本信息</h2>
        <div class="custom-route-grid">
          <label>路线名称<input v-model="form.title" placeholder="例如：柳东新区·我的周末路线" /></label>
          <label>一句话副标题<input v-model="form.subtitle" placeholder="选填" /></label>
          <label>城市<input v-model="form.city" placeholder="例如：柳州" /></label>
          <label>难度
            <select v-model="form.difficulty"><option v-for="d in difficultyOptions" :key="d">{{ d }}</option></select>
          </label>
          <label>距离（km）<input v-model="form.distanceKm" type="number" placeholder="不填自动计算" /></label>
          <label>预计时长（分钟）<input v-model="form.durationMin" type="number" /></label>
          <label>消耗（千卡）<input v-model="form.calories" type="number" /></label>
          <label>标签<input v-model="form.tags" placeholder="用逗号分隔，如：生态,湖景,摄影" /></label>
        </div>
        <label class="custom-route-textarea">路线介绍<textarea v-model="form.description" rows="3" placeholder="写下这条路线为什么值得走（不少于 10 字）"></textarea></label>
        <div class="custom-route-cover">
          <span>封面配图</span>
          <input type="file" accept="image/*" @change="chooseCover" />
          <img v-if="form.coverUrl" :src="form.coverUrl" alt="封面预览" />
        </div>
      </section>

      <section class="custom-route-card">
        <h2>02 · 打卡节点 <small>按顺序走</small></h2>
        <div v-for="(spot, i) in form.spots" :key="i" class="custom-route-spot">
          <strong>{{ i + 1 }}. {{ i === 0 ? '起点' : i === form.spots.length - 1 ? '终点' : '途经点' }}</strong>
          <button class="text-btn" @click="removeSpot(i)">删除</button>
          <div class="custom-route-grid">
            <label>名称<input v-model="spot.name" placeholder="打卡点名称" /></label>
            <label>地址<input v-model="spot.address" placeholder="地址" /></label>
            <label>纬度<input v-model="spot.lat" placeholder="24.38791" /></label>
            <label>经度<input v-model="spot.lng" placeholder="109.51022" /></label>
          </div>
          <label>看什么（选填）<input v-model="spot.description" /></label>
        </div>
        <button class="btn btn--ghost" @click="addSpot">＋ 添加打卡点</button>
        <TencentMapPicker :spots="form.spots" :height="300" @pick="onMapPick" />
        <p class="custom-route-hint">点击腾讯地图任意位置追加打卡点；相邻点相距超过 30 公里或不在中国境内的路线会被系统自动判定不合理并返还次数。</p>
      </section>

      <button class="btn btn--accent custom-route-submit" :disabled="submitting" @click="submit">{{ submitting ? '提交中…' : '提交自定义路线，交给平台审核' }}</button>

      <section class="custom-route-card">
        <h2>03 · 我的提交</h2>
        <p v-if="!mine.length" class="custom-route-hint">还没有提交过自定义路线。</p>
        <div v-for="item in mine" :key="item.id" class="custom-route-mine">
          <span>{{ item.title }}<small>{{ item.city }} · {{ item.auditReason || '等待审核' }}</small></span>
          <em>{{ statusText(item.status) }}</em>
        </div>
      </section>
    </template>
  </div>
</template>

<style scoped>
.custom-route-view { max-width: 1100px; margin: 0 auto; padding: 30px 24px 80px; }
.custom-route-view__hero { padding: 36px; border-radius: 22px; background: #183d30; color: #fff9e8; }
.custom-route-view__hero .eyebrow { color: #d6b36a; letter-spacing: .14em; font-size: 12px; }
.custom-route-view__hero h1 { margin: 10px 0; font-size: 42px; }
.custom-route-view__hero em { color: #d6b36a; font-style: normal; }
.custom-route-view__hero p { max-width: 640px; opacity: .78; line-height: 1.8; }
.custom-route-view__quota { margin-top: 18px; font-size: 16px; }
.custom-route-view__quota strong { font-size: 36px; color: #d6b36a; }
.custom-route-view__loading, .custom-route-view__locked { padding: 60px 20px; text-align: center; }
.custom-route-card { margin-top: 20px; padding: 24px; border: 1px solid #e6decf; border-radius: 16px; background: #fffdf7; }
.custom-route-card h2 { margin-bottom: 16px; color: #1f4e3d; font-size: 20px; }
.custom-route-card h2 small { font-size: 12px; color: #8c948b; font-weight: 400; }
.custom-route-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
.custom-route-grid label, .custom-route-textarea, .custom-route-spot label { display: flex; flex-direction: column; gap: 6px; color: #54665a; font-size: 12px; }
.custom-route-grid input, .custom-route-grid select, .custom-route-textarea textarea, .custom-route-spot input { padding: 9px 10px; border: 1px solid #dcd3c1; border-radius: 8px; background: #faf7ef; color: #263930; font-size: 13px; }
.custom-route-textarea { margin-top: 12px; }
.custom-route-cover { display: flex; align-items: center; gap: 14px; margin-top: 16px; font-size: 12px; }
.custom-route-cover img { width: 120px; height: 76px; object-fit: cover; border-radius: 8px; }
.custom-route-spot { position: relative; margin-bottom: 14px; padding: 14px; border-radius: 10px; background: #f7f2e7; }
.custom-route-spot .text-btn { position: absolute; right: 10px; top: 10px; border: 0; background: transparent; color: #b65132; cursor: pointer; }
.custom-route-spot .custom-route-grid { margin: 8px 0; }
.custom-route-hint { margin: 10px 0; font-size: 12px; color: #8c948b; line-height: 1.7; }
.custom-route-submit { width: 100%; margin-top: 16px; padding: 14px; font-size: 15px; }
.custom-route-mine { display: flex; justify-content: space-between; padding: 12px 0; border-bottom: 1px solid #eee8dc; font-size: 13px; }
.custom-route-mine small { display: block; margin-top: 4px; color: #8c948b; }
.custom-route-mine em { color: #a56b19; font-style: normal; }
</style>
