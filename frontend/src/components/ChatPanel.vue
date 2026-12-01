<script setup>
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { ElMessage } from 'element-plus'
import { Picture, Promotion, Connection, CircleCheckFilled, WarningFilled } from '@element-plus/icons-vue'
import { useAuthStore } from '@/stores/auth'
import { teamsApi } from '@/api/teams'
import { uploadApi } from '@/api/upload'
import { relativeTime } from '@/utils/format'
import SmartImage from './SmartImage.vue'

const props = defineProps({
  teamId: { type: [String, Number], required: true },
  teamName: { type: String, default: '队伍群聊' }
})

const auth = useAuthStore()
const messages = ref([])
const text = ref('')
const status = ref('connecting')
const loading = ref(true)
const sending = ref(false)
const messageBox = ref(null)
const fileInput = ref(null)
let socket = null
let reconnectTimer = null
let shouldReconnect = true

function normalizeMessages(data) {
  const list = Array.isArray(data) ? data : data?.records || data?.messages || []
  return list.map((message, index) => ({
    id: message.id || `history-${index}`,
    type: String(message.type || 'text').toLowerCase(),
    content: message.content,
    senderId: message.senderId,
    senderName: message.senderName || '队友',
    createdAt: message.createdAt || new Date().toISOString()
  }))
}

function scrollToBottom(behavior = 'smooth') {
  nextTick(() => {
    if (messageBox.value) {
      messageBox.value.scrollTo({ top: messageBox.value.scrollHeight, behavior })
    }
  })
}

function getWsUrl() {
  const envBase = import.meta.env.VITE_WS_BASE_URL
  const base = envBase || (import.meta.env.DEV
    ? `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.hostname}:8080`
    : `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}`)
  const token = encodeURIComponent(auth.token || auth.adminToken || 'guest')
  return `${base.replace(/\/$/, '')}/ws/chat?token=${token}&teamId=${props.teamId}`
}

function connect() {
  if (!props.teamId || typeof WebSocket === 'undefined') {
    status.value = 'offline'
    return
  }
  clearTimeout(reconnectTimer)
  status.value = 'connecting'
  try {
    socket = new WebSocket(getWsUrl())
  } catch {
    status.value = 'offline'
    return
  }

  socket.onopen = () => {
    status.value = 'online'
  }

  socket.onmessage = (event) => {
    try {
      const payload = JSON.parse(event.data)
      if (payload.type === 'system') {
        messages.value.push({
          id: `system-${Date.now()}`,
          type: 'system',
          content: payload.content,
          senderName: '系统',
          createdAt: new Date().toISOString()
        })
      } else {
        messages.value.push({
          id: payload.id || `ws-${Date.now()}-${Math.random()}`,
          type: String(payload.type || 'text').toLowerCase(),
          content: payload.content,
          senderId: payload.senderId,
          senderName: payload.senderName || '队友',
          createdAt: payload.createdAt || new Date().toISOString()
        })
      }
      scrollToBottom()
    } catch {
      messages.value.push({
        id: `raw-${Date.now()}`,
        type: 'text',
        content: String(event.data),
        senderId: 'unknown',
        senderName: '队友',
        createdAt: new Date().toISOString()
      })
      scrollToBottom()
    }
  }

  socket.onerror = () => {
    status.value = 'offline'
  }

  socket.onclose = () => {
    if (status.value !== 'offline') status.value = 'offline'
    socket = null
    if (shouldReconnect) {
      reconnectTimer = setTimeout(() => {
        if (status.value === 'offline') connect()
      }, 12000)
    }
  }
}

async function loadHistory() {
  loading.value = true
  try {
    const data = await teamsApi.messages(props.teamId)
    messages.value = normalizeMessages(data)
  } catch (error) {
    ElMessage.error(error.message || '聊天记录加载失败')
  } finally {
    loading.value = false
    scrollToBottom('auto')
  }
}

async function send() {
  const content = text.value.trim()
  if (!content || sending.value) return
  sending.value = true
  try {
    if (socket?.readyState === WebSocket.OPEN) {
      socket.send(JSON.stringify({ type: 'text', content }))
      text.value = ''
    } else {
      const message = await teamsApi.sendMessage(props.teamId, { type: 'text', content })
      messages.value.push(message)
      text.value = ''
      scrollToBottom()
    }
  } catch (error) {
    ElMessage.error(error.message || '消息发送失败')
  } finally {
    sending.value = false
  }
}

async function chooseImage() {
  fileInput.value?.click()
}

async function handleFile(event) {
  const file = event.target.files?.[0]
  if (!file) return
  if (!file.type.startsWith('image/')) {
    ElMessage.warning('请选择图片文件')
    return
  }
  sending.value = true
  try {
    const url = await uploadApi.upload(file)
    const payload = { type: 'image', content: url }
    if (socket?.readyState === WebSocket.OPEN) {
      socket.send(JSON.stringify(payload))
    } else {
      const message = await teamsApi.sendMessage(props.teamId, payload)
      messages.value.push(message)
      scrollToBottom()
    }
  } catch (error) {
    ElMessage.error(error.message || '图片发送失败')
  } finally {
    sending.value = false
    event.target.value = ''
  }
}

function isMine(message) {
  return Number(message.senderId) === Number(auth.currentUser?.id)
}

watch(
  () => props.teamId,
  async () => {
    disconnect()
    messages.value = []
    await loadHistory()
    shouldReconnect = true
    connect()
  }
)

onMounted(async () => {
  await loadHistory()
  connect()
})

function disconnect() {
  shouldReconnect = false
  clearTimeout(reconnectTimer)
  if (socket) {
    socket.close()
    socket = null
  }
}

onBeforeUnmount(disconnect)

defineExpose({ scrollToBottom })
</script>

<template>
  <section class="chat-panel">
    <header class="chat-panel__head">
      <div>
        <span class="chat-panel__eyebrow">TEAM RADIO</span>
        <h2>{{ teamName }}</h2>
      </div>
      <div class="chat-panel__status" :class="`is-${status}`">
        <Connection v-if="status === 'connecting'" class="is-spinning" />
        <CircleCheckFilled v-else-if="status === 'online'" />
        <WarningFilled v-else />
        <span>{{ status === 'online' ? '实时连接' : status === 'connecting' ? '连接中' : '离线演示' }}</span>
      </div>
    </header>

    <div ref="messageBox" v-loading="loading" class="chat-panel__messages">
      <div v-if="!loading && !messages.length" class="chat-panel__empty">
        <span>✦</span>
        <p>群聊刚刚创建，说声你好吧。</p>
      </div>
      <div
        v-for="message in messages"
        :key="message.id"
        class="chat-message"
        :class="{ 'chat-message--mine': isMine(message), 'chat-message--system': message.type === 'system' }"
      >
        <template v-if="message.type === 'system'">
          <span class="chat-message__system">{{ message.content }}</span>
        </template>
        <template v-else>
          <SmartImage
            v-if="!isMine(message)"
            :src="''"
            :alt="message.senderName"
            :seed="message.senderName"
            type="avatar"
            class="chat-message__avatar"
          />
          <div class="chat-message__body">
            <div class="chat-message__meta">
              <span>{{ isMine(message) ? '我' : message.senderName }}</span>
              <time>{{ relativeTime(message.createdAt) }}</time>
            </div>
            <div v-if="message.type === 'image'" class="chat-message__image">
              <SmartImage :src="message.content" alt="聊天图片" :seed="message.id" />
            </div>
            <div v-else class="chat-message__bubble">{{ message.content }}</div>
          </div>
          <SmartImage
            v-if="isMine(message)"
            :src="auth.currentUser?.avatar"
            :alt="auth.currentUser?.nickname || '我'"
            :seed="auth.currentUser?.nickname"
            type="avatar"
            class="chat-message__avatar"
          />
        </template>
      </div>
    </div>

    <footer class="chat-panel__composer">
      <input ref="fileInput" type="file" accept="image/*" hidden @change="handleFile" />
      <button class="chat-panel__tool" aria-label="发送图片" :disabled="sending" @click="chooseImage">
        <Picture />
      </button>
      <textarea
        v-model="text"
        rows="1"
        maxlength="500"
        placeholder="和队友说点什么…（Enter 发送）"
        @keydown.enter.exact.prevent="send"
      ></textarea>
      <button class="chat-panel__send" :disabled="!text.trim() || sending" @click="send">
        <Promotion />
        <span>发送</span>
      </button>
    </footer>
    <p v-if="status === 'offline'" class="chat-panel__offline-tip">
      实时服务暂不可用，当前消息将通过 HTTP 兜底发送。
    </p>
  </section>
</template>

<style scoped>
.chat-panel {
  display: flex;
  height: min(680px, calc(100vh - 220px));
  min-height: 480px;
  overflow: hidden;
  flex-direction: column;
  border: 1px solid var(--line);
  border-radius: var(--radius-lg);
  background: var(--paper);
  box-shadow: var(--shadow-2);
}

.chat-panel__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 20px 24px;
  border-bottom: 1px solid var(--line);
  background: linear-gradient(140deg, #f8f5ec, #f1f5ed);
}

.chat-panel__eyebrow {
  color: var(--terracotta);
  font-size: 8px;
  font-weight: 700;
  letter-spacing: 0.2em;
}

.chat-panel__head h2 {
  margin-top: 2px;
  color: var(--forest-deep);
  font-family: var(--font-display);
  font-size: 22px;
  font-weight: 600;
}

.chat-panel__status {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  color: var(--muted);
  font-size: 10px;
}

.chat-panel__status svg {
  width: 14px;
}

.chat-panel__status.is-online {
  color: var(--success);
}

.chat-panel__status.is-offline {
  color: var(--warning);
}

.chat-panel__status .is-spinning {
  animation: spin 1s linear infinite;
}

.chat-panel__messages {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 18px;
  overflow-y: auto;
  padding: 24px;
  background:
    radial-gradient(circle at 8% 10%, rgba(201, 167, 93, 0.06), transparent 30%),
    var(--paper);
}

.chat-panel__empty {
  display: flex;
  flex: 1;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  color: var(--muted);
  font-size: 12px;
}

.chat-panel__empty span {
  color: var(--gold);
  font-size: 30px;
}

.chat-message {
  display: flex;
  align-items: flex-start;
  gap: 9px;
}

.chat-message__avatar {
  width: 31px;
  height: 31px;
  margin-top: 2px;
  font-size: 12px;
}

.chat-message__body {
  max-width: min(72%, 520px);
}

.chat-message__meta {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 4px;
  color: var(--muted);
  font-size: 9px;
}

.chat-message__bubble {
  padding: 10px 13px;
  border-radius: 4px 16px 16px;
  background: #f1eee4;
  color: var(--ink-soft);
  font-size: 12px;
  line-height: 1.7;
  white-space: pre-wrap;
  word-break: break-word;
}

.chat-message--mine {
  flex-direction: row;
  justify-content: flex-end;
}

.chat-message--mine .chat-message__body {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
}

.chat-message--mine .chat-message__bubble {
  border-radius: 16px 4px 16px 16px;
  background: var(--forest);
  color: #fffdf7;
}

.chat-message__image {
  width: min(240px, 180px);
  overflow: hidden;
  border-radius: 12px;
}

.chat-message--system {
  justify-content: center;
}

.chat-message__system {
  padding: 4px 12px;
  border-radius: 999px;
  background: var(--ivory);
  color: var(--muted);
  font-size: 9px;
}

.chat-panel__composer {
  display: flex;
  align-items: flex-end;
  gap: 9px;
  padding: 14px 18px;
  border-top: 1px solid var(--line);
  background: var(--paper);
}

.chat-panel__tool {
  display: grid;
  width: 38px;
  height: 38px;
  flex: 0 0 auto;
  place-items: center;
  border: 1px solid var(--line);
  border-radius: 50%;
  background: var(--paper);
  color: var(--forest);
  cursor: pointer;
}

.chat-panel__tool svg {
  width: 16px;
}

.chat-panel__composer textarea {
  min-height: 38px;
  max-height: 110px;
  flex: 1;
  padding: 9px 13px;
  resize: none;
  border: 1px solid var(--line);
  border-radius: 12px;
  outline: none;
  background: #faf8f1;
  color: var(--ink);
  font-size: 12px;
  line-height: 1.6;
}

.chat-panel__composer textarea:focus {
  border-color: var(--forest-3);
}

.chat-panel__send {
  display: inline-flex;
  height: 38px;
  align-items: center;
  gap: 5px;
  padding: 0 16px;
  border: 0;
  border-radius: 999px;
  background: var(--forest);
  color: var(--paper);
  font-size: 11px;
  font-weight: 650;
  cursor: pointer;
}

.chat-panel__send:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.chat-panel__send svg {
  width: 14px;
}

.chat-panel__offline-tip {
  padding: 0 20px 11px;
  color: var(--warning);
  font-size: 9px;
}

@media (max-width: 768px) {
  .chat-panel {
    height: calc(100vh - 150px);
    min-height: 430px;
    border-radius: var(--radius-md);
  }
  .chat-panel__head {
    padding: 14px 16px;
  }
  .chat-panel__head h2 {
    font-size: 18px;
  }
  .chat-panel__messages {
    padding: 16px;
    gap: 14px;
  }
  .chat-message__body {
    max-width: 82%;
  }
  .chat-panel__composer {
    padding: 10px 12px;
  }
  .chat-panel__send span {
    display: none;
  }
  .chat-panel__send {
    width: 38px;
    padding: 0;
    justify-content: center;
  }
}
</style>
