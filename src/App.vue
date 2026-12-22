<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import TabBar from './components/TabBar.vue'
import InstallGuide from './components/InstallGuide.vue'
import { feedSyncNotice } from './api/feed-events'
import { recommendationSyncNotice } from './api/recommendation-events'
import { explanationSyncNotice } from './api/explanation-events'
import { APP_TABS } from './lib/tabs'

// 활동 기록 · 추천 기록 전송 상태 중 하나만 보인다(저장 실패 경고가 보관 중 안내보다 먼저).
const syncNotice = computed(() => {
  const notices = [feedSyncNotice.value, recommendationSyncNotice.value, explanationSyncNotice.value]
  return notices.find((text) => text.includes('저장하지 못했')) || notices.find(Boolean) || ''
})
const route = useRoute()
const router = useRouter()
const framed = computed(() => route.meta.frame === true)
const motion = ref('settle')

const tabs: readonly string[] = APP_TABS.map(tab => tab.name)
const rank: Record<string, number> = {
  login: 0,
  onboarding: 0,
  home: 1,
  mindmap: 1,
  search: 1,
  profile: 1,
  holdings: 2,
  account: 2,
  privacy: 2,
  terms: 2,
  move: 3,
  theme: 3,
  reels: 4,
}

router.beforeEach((to, from) => {
  if (!from.name) {
    motion.value = 'settle'
    return
  }
  const fromTab = tabs.indexOf(String(from.name))
  const toTab = tabs.indexOf(String(to.name))
  if (fromTab >= 0 && toTab >= 0 && fromTab !== toTab) {
    motion.value = toTab > fromTab ? 'forward' : 'back'
    return
  }
  const delta = (rank[String(to.name)] ?? 0) - (rank[String(from.name)] ?? 0)
  if (delta > 0) motion.value = 'push'
  else if (delta < 0) motion.value = 'pop'
  else motion.value = 'fade'
})
</script>

<template>
  <div class="shell" :class="{ framed }">
    <a class="skip" href="#main">본문으로 건너뛰기</a>
    <p v-if="syncNotice" class="feed-sync-notice" role="status">{{ syncNotice }}</p>
    <div id="main" class="stage">
      <RouterView v-slot="{ Component, route: viewRoute }">
        <Transition :name="motion">
          <component :is="Component" :key="viewRoute.fullPath" />
        </Transition>
      </RouterView>
    </div>
    <Transition name="dock">
      <TabBar v-if="framed" />
    </Transition>
    <InstallGuide />
  </div>
</template>

<style scoped>
.feed-sync-notice { position: absolute; z-index: 20; top: 8px; left: 12px; right: 12px; margin: 0; padding: 8px 12px; border-radius: 8px; background: #382c25; color: #f7ebda; font-size: 12px; }
</style>
