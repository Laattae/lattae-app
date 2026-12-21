<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue'
import { discoverFeedWithContext, getFeedContext, recordRecommendation } from '@/api/feed'
import type { RankingContext } from '@/feed/session'
import { feedAccountEpoch } from '@/api/feed-events'
import BrewMark from '@/components/BrewMark.vue'
import Icon from '@/components/Icon.vue'
import FeedThumbnail from '@/components/FeedThumbnail.vue'
import PullIndicator from '@/components/PullIndicator.vue'
import { usePullToRefresh } from '@/lib/use-pull-refresh'
import { selectPreview } from '@/feed/preview'
import { gridCache, type ExploreItem, type GridState } from '@/feed/search-grid-cache'
import type { FeedAction, FeedVideo, RankedVideo } from '@/feed/types'

const PAGE_SIZE = 12
const query = ref(''), ready = ref(false), failed = ref(false), count = ref(PAGE_SIZE)
const warnings = ref<string[]>([])
const all = shallowRef<ExploreItem[]>([])
const scroller = ref<HTMLElement | null>(null), sentinel = ref<HTMLElement | null>(null)
let observer: IntersectionObserver | undefined
let generation = 0
let frame = 0
let motion: MediaQueryList | undefined
let recorder: Awaited<ReturnType<typeof getFeedContext>>['history'] | undefined
const impressions = new Set<string>()
const slates = new Map<string, RankedVideo>()
let gridContext: Awaited<ReturnType<typeof getFeedContext>> | undefined
// 처음 순위를 계산할 때 쓴 입력. 이후 노출 기록이 이력 캐시를 바꿔도 모든 페이지 실행에 이 값을 기록한다.
let gridRanking: RankingContext | undefined
let observationGeneration = 0
const previewId = ref<string | null>(null)
const normalized = (text: string) => text.normalize('NFKC').toLowerCase().replace(/\s/g, '')
const matches = computed(() => all.value.filter((item) => item.search.includes(normalized(query.value))))
const sheets = computed(() => {
  const shown = matches.value.slice(0, count.value)
  return Array.from({ length: Math.ceil(shown.length / PAGE_SIZE) }, (_, index) => ({
    key: String(index), label: String(index + 1) + '페이지', first: index === 0,
    items: shown.slice(index * PAGE_SIZE, (index + 1) * PAGE_SIZE),
  }))
})

async function observe() {
  const epoch = ++observationGeneration
  const context = gridContext, ranking = gridRanking
  if (!context || !ranking) return
  const missing = sheets.value.flatMap(sheet => sheet.items).filter(item => !slates.has(item.key))
  for (let index=0;index<missing.length;index+=PAGE_SIZE) {
    const batch = await recordRecommendation(context,missing.slice(index,index+PAGE_SIZE).map(item=>item.row),'grid',query.value ? 'search' : slates.size ? 'append' : 'initial',query.value || undefined,ranking)
    if (epoch !== observationGeneration || context !== gridContext) return
    batch.forEach(row => slates.set(row.video.id,row))
  }
  schedulePreview()
  observer?.disconnect()
  if (!sentinel.value || !scroller.value || count.value >= matches.value.length) return
  observer = new IntersectionObserver((entries) => {
    if (!entries.some((entry) => entry.isIntersecting)) return
    count.value += PAGE_SIZE
    void nextTick(observe)
  }, { root: scroller.value, rootMargin: '160px 0px' })
  observer.observe(sentinel.value)
}

function schedulePreview() {
  cancelAnimationFrame(frame)
  frame = requestAnimationFrame(updatePreview)
}

function updatePreview() {
  const root = scroller.value
  if (!root || document.hidden) { previewId.value = null; return }
  const bounds = root.getBoundingClientRect()
  const header = root.querySelector('.bar')?.getBoundingClientRect()
  const tabs = root.closest('.shell')?.querySelector('.tabs')?.getBoundingClientRect()
  const viewport = { left: bounds.left, right: bounds.right, top: Math.max(bounds.top, header?.bottom ?? bounds.top), bottom: Math.min(bounds.bottom, tabs?.top ?? bounds.bottom) }
  const tiles = [...root.querySelectorAll<HTMLElement>('[data-preview-id]')].map((element) => ({ id: element.dataset.previewId!, ...rect(element) }))
  for (const tile of tiles) {
    const visible = Math.max(0,Math.min(tile.bottom,viewport.bottom)-Math.max(tile.top,viewport.top)) * Math.max(0,Math.min(tile.right,viewport.right)-Math.max(tile.left,viewport.left))
    if (visible / Math.max(1,(tile.bottom-tile.top)*(tile.right-tile.left)) < 0.6 || impressions.has(tile.id)) continue
    const item = all.value.find(item => item.key === tile.id)
    if (item && recorder && slates.has(tile.id)) { impressions.add(tile.id); recordGrid(item.video,{type:'impression'}) }
  }
  previewId.value = motion?.matches ? null : selectPreview(tiles, viewport)
}

function rect(element: HTMLElement) {
  const { top, bottom, left, right } = element.getBoundingClientRect()
  return { top, bottom, left, right }
}

function recordGrid(video: FeedVideo, action: FeedAction) {
  recorder?.record(video,action,'grid',slates.get(video.id))
}

function visibility() {
  if (document.hidden) { cancelAnimationFrame(frame); previewId.value = null }
  else schedulePreview()
}

// 당겨서 새로고침: 피드 목록을 다시 받는다
const { distance, refreshing } = usePullToRefresh(scroller, () => load(true))

/** 캐시된 결과를 화면에 놓는다(다시 받지 않는다). */
function apply(state: GridState) {
  recorder = state.context.history; gridContext = state.context; gridRanking = state.ranking
  warnings.value = state.warnings; all.value = state.items
  slates.clear(); state.slates.forEach((row, id) => slates.set(id, row))
}

/** quiet: 당겨서 새로고침 · 캐시가 오래됐을 때. 지금 목록을 둔 채로 다시 받는다(로딩 화면으로 바꾸지 않는다). */
async function load(quiet = false) {
  const current = ++generation, epoch = feedAccountEpoch.value
  recorder = undefined; gridContext = undefined; gridRanking = undefined; previewId.value = null; observationGeneration++
  if (!quiet) ready.value = false
  failed.value = false
  warnings.value = []
  try {
    const context = await getFeedContext()
    const { rows: ranked, ranking } = await discoverFeedWithContext('',context)
    if (current !== generation) return
    const catalog = context.catalog
    warnings.value = catalog.warnings ?? []
    recorder = context.history; gridContext = context; gridRanking = ranking; impressions.clear(); slates.clear()
    all.value = ranked.map((row) => {
      const {video} = row
      const companies = catalog.stocks.filter((stock) => video.stockCodes.includes(stock.code))
      return { key: video.id, name: video.title, video, row,
        to: '/reels/' + video.id,
        search: normalized([video.title, video.summary, ...video.newsTags.map((tag) => tag.label),
          ...video.stockTags.map((tag) => tag.label), ...companies.flatMap((stock) => [stock.code, stock.name, ...stock.aliases])].join(' ')),
      }
    })
    gridCache.save(epoch, { context, ranking, items: all.value, warnings: warnings.value, slates }, count.value)
  } catch { if (current === generation) failed.value = true }
  finally { if (current === generation) { ready.value = true; await nextTick(); observe() } }
}

/** 들어올 때: 같은 계정으로 받아 둔 결과가 있으면 바로 보이고, 오래됐으면 보인 채로 다시 받는다. */
async function enter() {
  const cached = gridCache.read(feedAccountEpoch.value)
  if (!cached) return load()
  apply(cached.snapshot.value)
  count.value = cached.snapshot.count
  ready.value = true
  await nextTick()
  if (scroller.value) scroller.value.scrollTop = cached.snapshot.scrollTop
  void observe()
  if (cached.stale) void load(true)
}

watch(query, async () => { previewId.value = null; count.value = PAGE_SIZE; slates.clear(); impressions.clear(); observationGeneration++; await nextTick(); scroller.value?.scrollTo({ top: 0 }); void observe() })
watch(feedAccountEpoch, () => { void load() })
onMounted(() => {
  motion = window.matchMedia('(prefers-reduced-motion: reduce)')
  motion.addEventListener('change', schedulePreview)
  void enter()
  window.addEventListener('resize', schedulePreview)
  document.addEventListener('visibilitychange', visibility)
})
onBeforeUnmount(() => {
  gridCache.remember(feedAccountEpoch.value, count.value, scroller.value?.scrollTop ?? 0)
  generation++; observationGeneration++; observer?.disconnect(); cancelAnimationFrame(frame)
  motion?.removeEventListener('change', schedulePreview)
  window.removeEventListener('resize', schedulePreview)
  document.removeEventListener('visibilitychange', visibility)
})
</script>

<template>
  <div ref="scroller" class="view" @scroll.passive="schedulePreview">
    <header class="bar">
      <label class="finder">
        <Icon name="search" />
        <span class="sr-only">뉴스, 종목, 주제 검색</span>
        <input v-model="query" type="search" placeholder="뉴스, 종목, 관심 주제" autocomplete="off" />
      </label>
    </header>
    <PullIndicator :distance="distance" :refreshing="refreshing" />
    <p v-for="warning in warnings" :key="warning" class="note" role="status">{{ warning }}</p>
    <div v-if="!ready" class="grid skeleton" role="status" aria-busy="true" aria-label="뉴스를 불러오는 중">
      <span v-for="n in 12" :key="n" class="bone" :style="{ '--i': n }"></span>
    </div>
    <div v-else-if="failed" class="empty" role="alert">
      <p class="note">뉴스를 불러오지 못했습니다.</p>
      <button type="button" class="text-btn" @click="load()">다시 시도</button>
    </div>
    <div v-else-if="!sheets.length" class="empty" role="status">
      <BrewMark kind="roast" :size="96" />
      <p class="note">
        {{ query.trim() ? '검색한 뉴스가 없습니다.' : '표시할 뉴스가 없습니다.' }}
      </p>
    </div>
    <template v-else>
      <section v-for="sheet in sheets" :key="sheet.key" class="sheet" :aria-label="sheet.label">
        <div class="grid">
          <RouterLink
            v-for="(item, index) in sheet.items"
            :key="item.key"
            class="cell"
            :class="{ in: sheet.first }"
            :style="sheet.first ? { '--i': index } : undefined"
            data-kind="reel"
            :data-preview-id="item.key"
            :to="item.to"
            :aria-label="`${item.name}, 영상 보기`"
            @click="recordGrid(item.video, { type: 'click' })"
          >
            <FeedThumbnail :video="item.video" :active="previewId === item.key" />
            <Icon class="mark" name="reels" />
            <span class="sr-only">뉴스 영상</span>
            <h2>{{ item.name }}</h2>
          </RouterLink>
        </div>
      </section>
      <div ref="sentinel" class="sentinel" aria-hidden="true"></div>
      <p v-if="count >= matches.length" class="note end-note" role="status">{{ matches.length }}개의 뉴스를 모두 확인했습니다.</p>
      <p class="sr-only" role="status">{{ sheets.length }}페이지를 표시하는 중</p>
    </template>
  </div>
</template>

<style scoped>
.end-note { padding: 16px 20px 96px; text-align: center; }
.pad { padding: 0 16px; }
.empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  padding: 28px 24px;
  text-align: center;
}
.finder {
  display: flex;
  flex: 1;
  align-items: center;
  gap: 8px;
  min-height: 40px;
  padding: 0 12px;
  border-radius: 10px;
  background: var(--bg-raised);
  color: var(--muted);
}
.finder input {
  flex: 1;
  min-width: 0;
  min-height: 40px;
  border: 0;
  background: transparent;
  color: var(--text);
}
.finder input:focus { outline: none; }
.finder:focus-within { outline: 2px solid var(--text); outline-offset: 2px; }
.view {
  scroll-snap-type: y proximity;
}
.sheet {
  scroll-snap-align: start;
  scroll-margin-top: var(--header-h);
}
.sentinel { height: 1px; }
/* 불러오는 동안 실제 그리드와 같은 칸(3열)을 비워 둔다 */
.skeleton .bone {
  background: linear-gradient(100deg, var(--canvas) 30%, var(--bg-raised) 50%, var(--canvas) 70%) 0 0 / 300% 100%;
  animation: shimmer 1.4s ease-in-out infinite;
  animation-delay: calc(var(--i) * 40ms);
}
@keyframes shimmer { from { background-position: 100% 0; } to { background-position: 0 0; } }
@media (prefers-reduced-motion: reduce) { .skeleton .bone { animation: none; } }
.grid {
  --peek: 0.22;
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  grid-auto-rows: minmax(112px, calc((100dvh - var(--header-h) - var(--tab-h) - 6px) / (4 + var(--peek))));
  gap: 2px;
}
.cell {
  position: relative;
  display: flex;
  min-height: 0;
  flex-direction: column;
  justify-content: flex-start;
  gap: 4px;
  padding: 0;
  overflow: hidden;
  background: var(--bg-raised);
  color: #fff;
  text-decoration: none;
}
.cell[data-kind='reel'] {
  background: var(--canvas);
}
.mark {
  position: absolute;
  top: 8px;
  right: 8px;
  z-index: 2;
  box-shadow: none;
  filter: drop-shadow(0 1px 3px #211a16);
}
.cell[data-kind='reel'] h2 {
  position: absolute;
  z-index: 1;
  right: 0;
  bottom: 0;
  left: 0;
  padding: 28px 7px 8px;
  background: linear-gradient(transparent, rgb(23 18 15 / 88%));
  display: -webkit-box;
  overflow: hidden;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  max-height: 64px;
  text-shadow: 0 1px 3px #211a16;
}
.cell:focus-visible { outline: 3px solid var(--accent); outline-offset: -3px; }
h2, p { margin: 0; }
h2 { font-size: 13px; line-height: 1.3; }
p {
  display: -webkit-box;
  overflow: hidden;
  color: var(--muted);
  font-size: 12px;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 3;
}
@media (prefers-reduced-motion: reduce) {
  .view { scroll-snap-type: none; }
}
</style>
