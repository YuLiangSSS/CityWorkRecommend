<script setup>
import { onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ArrowLeft, Calendar, Location, UserFilled, Warning } from '@element-plus/icons-vue'
import ChatPanel from '@/components/ChatPanel.vue'
import SmartImage from '@/components/SmartImage.vue'
import PageLoader from '@/components/PageLoader.vue'
import { teamsApi } from '@/api/teams'
import { formatDate, statusText } from '@/utils/format'

const route = useRoute()
const router = useRouter()
const team = ref(null)
const loading = ref(true)

async function loadTeam() {
  try {
    team.value = await teamsApi.detail(route.params.id)
  } finally {
    loading.value = false
  }
}

onMounted(loadTeam)
</script>

<template>
  <div class="team-chat-page">
    <PageLoader v-if="loading" variant="page" text="正在接通队伍频道…" />
    <template v-else-if="team">
      <div class="team-chat-top">
        <button class="text-link" @click="router.push(`/teams/${team.id}`)"><ArrowLeft /> 返回队伍</button>
        <div class="team-chat-top__route">
          <span>{{ team.routeTitle }}</span>
          <i></i>
          <span>{{ statusText(team.status) }}</span>
        </div>
      </div>
      <div class="team-chat-layout">
        <ChatPanel :team-id="team.id" :team-name="team.title" class="team-chat-panel" />
        <aside class="chat-aside">
          <div class="chat-aside__card">
            <SmartImage :src="team.routeCover" :alt="team.routeTitle" :seed="team.routeId" class="chat-aside__cover" />
            <div class="chat-aside__body">
              <span class="eyebrow">This walk</span>
              <h2>{{ team.routeTitle }}</h2>
              <div class="chat-aside__item"><Calendar /><span>{{ formatDate(team.startTime, true) }}</span></div>
              <div class="chat-aside__item"><Location /><span>{{ team.meetingPoint }}</span></div>
              <div class="chat-aside__item"><UserFilled /><span>{{ team.currentMembers }}/{{ team.maxMembers }} 位同行者</span></div>
            </div>
          </div>
          <div class="chat-members">
            <span class="eyebrow">The crew</span>
            <div class="chat-members__list">
              <div v-for="member in team.members" :key="member.id" class="chat-member">
                <SmartImage :src="member.avatar" :alt="member.nickname" :seed="member.nickname" type="avatar" class="chat-member__avatar" />
                <div><strong>{{ member.nickname }}</strong><span>{{ member.role === 'LEADER' ? '队长' : '队员' }}</span></div>
                <i :class="{ 'is-online': member.userId !== 17 }"></i>
              </div>
            </div>
          </div>
          <div class="chat-note">
            <Warning />
            <p>群聊仅限本队成员。请尊重隐私，不随意截图或传播他人信息。</p>
          </div>
        </aside>
      </div>
    </template>
  </div>
</template>

<style scoped>
.team-chat-page {
  min-height: calc(100vh - 76px);
  padding: 20px 0 50px;
  background:
    radial-gradient(circle at 90% 6%, rgba(201, 167, 93, 0.07), transparent 22%),
    var(--ivory);
}

.team-chat-top {
  display: flex;
  width: min(1220px, calc(100% - 64px));
  align-items: center;
  justify-content: space-between;
  margin: 0 auto 17px;
}

.team-chat-top .text-link {
  border: 0;
  background: transparent;
  cursor: pointer;
}

.team-chat-top__route {
  display: flex;
  align-items: center;
  gap: 8px;
  color: var(--muted);
  font-size: 9px;
}

.team-chat-top__route i {
  width: 3px;
  height: 3px;
  border-radius: 50%;
  background: var(--terracotta);
}

.team-chat-layout {
  display: grid;
  width: min(1220px, calc(100% - 64px));
  grid-template-columns: minmax(0, 1fr) 285px;
  gap: 22px;
  margin: 0 auto;
}

.team-chat-panel {
  height: calc(100vh - 188px);
}

.chat-aside {
  min-width: 0;
}

.chat-aside__card {
  overflow: hidden;
  border: 1px solid var(--line);
  border-radius: var(--radius-md);
  background: var(--paper);
}

.chat-aside__cover {
  height: 128px;
}

.chat-aside__body {
  padding: 18px;
}

.chat-aside__body h2 {
  margin: 3px 0 12px;
  color: var(--forest-deep);
  font-family: var(--font-display);
  font-size: 19px;
  font-weight: 600;
  line-height: 1.4;
}

.chat-aside__item {
  display: flex;
  align-items: flex-start;
  gap: 7px;
  margin-top: 7px;
  color: var(--muted);
  font-size: 9px;
  line-height: 1.6;
}

.chat-aside__item svg {
  width: 12px;
  flex: 0 0 auto;
  margin-top: 1px;
  color: var(--terracotta);
}

.chat-members {
  margin-top: 15px;
  padding: 18px;
  border: 1px solid var(--line);
  border-radius: var(--radius-md);
  background: var(--paper);
}

.chat-members__list {
  margin-top: 10px;
}

.chat-member {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 7px 0;
  border-top: 1px dashed var(--line);
}

.chat-member:first-child {
  border-top: 0;
}

.chat-member__avatar {
  width: 28px;
  height: 28px;
  font-size: 10px;
}

.chat-member div {
  display: flex;
  flex: 1;
  flex-direction: column;
}

.chat-member strong {
  color: var(--ink);
  font-size: 9px;
}

.chat-member span {
  color: var(--muted);
  font-size: 7px;
}

.chat-member > i {
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: var(--line-dark);
}

.chat-member > i.is-online {
  background: var(--success);
}

.chat-note {
  display: flex;
  gap: 8px;
  margin-top: 14px;
  padding: 13px;
  border-radius: 12px;
  background: var(--gold-soft);
}

.chat-note svg {
  width: 13px;
  flex: 0 0 auto;
  margin-top: 2px;
  color: #94722f;
}

.chat-note p {
  color: #8f713e;
  font-size: 8px;
  line-height: 1.7;
}

@media (max-width: 900px) {
  .team-chat-layout {
    grid-template-columns: 1fr;
  }
  .chat-aside {
    display: none;
  }
}

@media (max-width: 768px) {
  .team-chat-page {
    min-height: calc(100vh - 62px);
    padding: 11px 0 calc(var(--mobile-tab-height) + 20px);
  }
  .team-chat-top,
  .team-chat-layout {
    width: calc(100% - 24px);
  }
  .team-chat-top {
    margin-bottom: 10px;
  }
  .team-chat-top__route {
    display: none;
  }
  .team-chat-panel {
    height: calc(100vh - 184px);
  }
}
</style>
