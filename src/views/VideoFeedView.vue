<script setup lang="ts">
import { nextTick, onBeforeUnmount, ref, shallowRef, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { getFeedContext, recordRecommendation } from '@/api/feed'
import { feedAccountEpoch } from '@/api/feed-events'
import { createFeedSession } from '@/feed/session'
import type { FeedAction, FeedHistory, FeedVideo, RankedVideo } from '@/feed/types'
import FeedVideoCard from '@/components/FeedVideoCard.vue'
import Icon from '@/components/Icon.vue'

const route = useRoute(), router = useRouter()
const deck = ref<HTMLElement | null>(null)
const rows = shallowRef<RankedVideo[]>([])
const history = shallowRef<FeedHistory>({})
const active = ref(0), ready = ref(false), failed = ref(false), exhausted = ref(false)
const warnings = ref<string[]>([])
let context: Awaited<ReturnType<typeof getFeedContext>> | undefined
let session: ReturnType<typeof createFeedSession> | undefined
let observer: IntersectionObserver | undefined
let generation = 0, appending = false

async function append() {
  if (appending || !session || exhausted.value) return
  appending = true
  const current = generation, previous = session
  const { rows: next, context: ranking } = await session.nextWithContext(8)
  if (current !== generation || session !== previous) return
  const batch = await recordRecommendation(context!, next, 'player', rows.value.length ? 'append' : 'initial', undefined, ranking)
  if (current !== generation || session !== previous) return
  rows.value = [...rows.value, ...batch]
  exhausted.value = session.exhausted
  await nextTick()
  bind()
  appending = false
}

function bind() {
  observer?.disconnect()
  if (!deck.value) return
  observer = new IntersectionObserver((entries) => {
    const visible = entries.filter((entry) => entry.isIntersecting && entry.intersectionRatio >= 0.6).sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0]
    if (!visible) return
    active.value = Number(visible.target.getAttribute('data-index'))
    if (active.value >= rows.value.length - 3) void append()
  }, { root: deck.value, threshold: [0.6, 0.85] })
  deck.value.querySelectorAll('[data-index]').forEach((element) => observer?.observe(element))
}

async function load() {
  const current = ++generation
  observer?.disconnect()
  rows.value = []
  ready.value = false; failed.value = false; exhausted.value = false
  warnings.value = []
  // Old cards must flush their last playback event to the old account context.
  await nextTick()
  if (current !== generation) return
  context = undefined; session = undefined; active.value = 0; appending = false
  try {
    const next = await getFeedContext()
    if (current !== generation) return
    context = next
    warnings.value = next.catalog.warnings ?? []
    history.value = { ...next.history.read() }
    session = createFeedSession(next.catalog, next.preferences, next.history.read, String(route.params.reelId ?? ''), next.rank, next.hiddenFeedIds)
    await append()
  } catch { if (current === generation) failed.value = true }
  finally { if (current === generation) ready.value = true }
}

function record(row: RankedVideo, action: FeedAction) {
  if (!context) return
  context.history.record(row.video, action, 'player', row)
  history.value = { ...context.history.read() }
}

function onKey(event: KeyboardEvent) {
  if ((event.target as HTMLElement).closest('button, a, video')) return
  if (!['ArrowDown', 'ArrowUp'].includes(event.key)) return
  event.preventDefault()
  deck.value?.scrollBy({ top: (event.key === 'ArrowDown' ? 1 : -1) * deck.value.clientHeight,
    behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
}

watch(() => route.params.reelId, () => { void load() }, { immediate: true })
watch(feedAccountEpoch, () => { void load() })
onBeforeUnmount(() => { generation++; observer?.disconnect() })
</script>

<template>
  <div class="video-feed">
    <h1 class="sr-only">맞춤 뉴스 피드</h1>
    <p v-for="warning in warnings" :key="warning" class="catalog-warning" role="status">{{ warning }}</p>
    <!-- 불러오는 동안 영상 카드와 같은 자리(영상 · 제목 · 이유 · 버튼)를 비워 둔다 -->
    <div v-if="!ready && !rows.length" class="reel-skeleton" role="status" aria-busy="true" aria-label="뉴스를 불러오는 중">
      <span class="bone media"></span>
      <div class="lines">
        <span class="bone chip"></span>
        <span class="bone line"></span>
        <span class="bone line short"></span>
      </div>
      <div class="rail">
        <span v-for="n in 3" :key="n" class="bone dot"></span>
      </div>
    </div>
    <div v-else-if="!rows.length" class="wait" role="status">
      <template v-if="failed">
        <p>뉴스를 불러오지 못했습니다.</p>
        <button type="button" @click="load">다시 시도</button>
      </template>
      <p v-else>표시할 뉴스가 없습니다.</p>
    </div>
    <div v-else ref="deck" class="deck" tabindex="0" aria-label="뉴스 피드, 위아래 방향키로 이동" @keydown="onKey">
      <article v-for="(row, index) in rows" :key="row.video.id" :data-index="index" class="item">
        <FeedVideoCard :video="row.video" :active="index === active" :load-media="Math.abs(index - active) <= 1"
          :liked="history[row.video.id]?.liked === true" :saved="history[row.video.id]?.saved === true"
          :reason="row.reasons[0] ?? '새로운 뉴스'" @action="record(row, $event)" />
      </article>
      <p v-if="exhausted" class="end" role="status">준비된 뉴스를 모두 확인했습니다.</p>
    </div>
    <button type="button" class="back icon-btn" aria-label="뒤로" @click="router.back()"><Icon name="back" /></button>
  </div>
</template>

<style scoped>
.reel-skeleton { position: relative; flex: 1; min-height: 0; }
.reel-skeleton .bone {
  display: block;
  background: linear-gradient(100deg, #2c231e 30%, #3a2f28 50%, #2c231e 70%) 0 0 / 300% 100%;
  animation: shimmer 1.4s ease-in-out infinite;
}
.reel-skeleton .media { position: absolute; inset: 0; }
.reel-skeleton .lines {
  position: absolute; left: 16px; right: 72px; bottom: calc(var(--tab-h) + 24px + env(safe-area-inset-bottom));
  display: flex; flex-direction: column; gap: 10px;
}
.reel-skeleton .lines .bone { background-color: #4a3d34; background-image: linear-gradient(100deg, #4a3d34 30%, #5c4c41 50%, #4a3d34 70%); border-radius: 6px; }
.reel-skeleton .chip { width: 88px; height: 20px; border-radius: 999px !important; }
.reel-skeleton .line { width: 100%; height: 16px; }
.reel-skeleton .line.short { width: 62%; }
.reel-skeleton .rail {
  position: absolute; right: 16px; bottom: calc(var(--tab-h) + 24px + env(safe-area-inset-bottom));
  display: flex; flex-direction: column; gap: 16px;
}
.reel-skeleton .dot { width: 40px; height: 40px; border-radius: 50%; background-color: #4a3d34; background-image: linear-gradient(100deg, #4a3d34 30%, #5c4c41 50%, #4a3d34 70%); }
@keyframes shimmer { from { background-position: 100% 0; } to { background-position: 0 0; } }
@media (prefers-reduced-motion: reduce) { .reel-skeleton .bone { animation: none; } }
.video-feed, .deck, .wait { height: 100%; }
.video-feed { display: flex; flex-direction: column; position: relative; overflow: hidden; background: #211a16; color: #f7ebda; }
.deck { flex: 1; min-height: 0; height: auto; overflow-y: auto; scroll-snap-type: y mandatory; overscroll-behavior: contain; scrollbar-width: none; }
.catalog-warning { flex: none; margin: 0; padding: 12px 16px 12px 52px; font-size: 12px; line-height: 1.5; }
.item { height: 100%; scroll-snap-align: start; scroll-snap-stop: always; overflow: hidden; }
.back { position: absolute; top: 8px; left: 8px; z-index: 3; border: 0; color: #f7ebda; background: rgb(33 26 22 / 75%); }
.wait { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 12px; }
.wait button { padding: 8px 14px; border: 1px solid currentColor; border-radius: 8px; color: inherit; background: transparent; }
.end { padding: 20px 20px 100px; text-align: center; font-size: 13px; }
</style>
