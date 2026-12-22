<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import Icon from '@/components/Icon.vue'
import MindmapCanvas from '@/components/MindmapCanvas.vue'
import { mindmapClient } from '@/api/mindmap'
import { getRecommendedReelRoute } from '@/api/feed'
import { feedAccountEpoch } from '@/api/feed-events'
import { connectedNodes, filterMindmap, nodeEvidence } from '@/mindmap/model'
import { NODE_TYPES, type MindmapData, type MindmapDays, type MindmapNodeType } from '@/mindmap/types'

const kinds: { type: MindmapNodeType; label: string; color: string }[] = [
  { type: 'keyword', label: '키워드', color: '#91b5a1' }, { type: 'person', label: '인물', color: '#c1a0cf' },
  { type: 'issue', label: '시사', color: '#8faac4' }, { type: 'event', label: '사건', color: '#d89179' },
  { type: 'stock', label: '관련 종목', color: '#d8b477' },
]
const labelFor = (type: MindmapNodeType) => kinds.find(k => k.type === type)?.label ?? type
const graph = ref<MindmapData | null>(null), days = ref<MindmapDays>(7), busy = ref(true)
const error = ref(''), renderError = ref(''), query = ref(''), stockCode = ref(''), minWeight = ref(0)
const shownTypes = ref<MindmapNodeType[]>([...NODE_TYPES]), selectedId = ref<string | null>(null), listMode = ref(false)
const canvas = ref<InstanceType<typeof MindmapCanvas> | null>(null)
const roots = computed(() => graph.value?.nodes.filter(n => n.subscribed) ?? [])
const visible = computed(() => graph.value ? filterMindmap(graph.value, { query: query.value, stockCode: stockCode.value,
  minWeight: minWeight.value, types: shownTypes.value }) : null)
const satellites = computed(() => visible.value?.nodes.filter(n => !n.subscribed) ?? [])
const selected = computed(() => visible.value?.nodes.find(n => n.id === selectedId.value) ?? null)
const articles = computed(() => graph.value && selectedId.value ? nodeEvidence(graph.value, selectedId.value) : [])
const neighbors = computed(() => visible.value && selectedId.value ? connectedNodes(visible.value, selectedId.value) : [])
const router = useRouter(), openingReel = ref(false), reelNotice = ref('')
let disposed = false
let request = 0

async function openRecommendedReel() {
  if (openingReel.value) return
  openingReel.value = true; reelNotice.value = ''
  const account = feedAccountEpoch.value
  try {
    const target = await getRecommendedReelRoute()
    if (disposed || account !== feedAccountEpoch.value) return
    if (target) await router.push(target)
    else reelNotice.value = '지금 볼 수 있는 추천 릴스가 없어요.'
  } catch {
    if (!disposed && account === feedAccountEpoch.value) reelNotice.value = '추천 릴스를 불러오지 못했어요. 다시 시도해 주세요.'
  } finally { openingReel.value = false }
}

async function load(fresh = false) {
  const started = ++request, period = days.value
  if (graph.value?.days !== period) graph.value = null
  busy.value = true; error.value = ''; renderError.value = ''; selectedId.value = null
  try {
    const data = await mindmapClient.load(period, fresh)
    if (started === request) {
      graph.value = data
      if (!data.nodes.some(n => n.stockCode === stockCode.value && n.subscribed)) stockCode.value = ''
    }
  } catch {
    if (started === request) error.value = '뉴스 연결을 불러오지 못했어요. 잠시 후 다시 시도해 주세요.'
  } finally { if (started === request) busy.value = false }
}
function toggleType(type: MindmapNodeType) {
  shownTypes.value = shownTypes.value.includes(type) ? shownTypes.value.filter(t => t !== type) : [...shownTypes.value, type]
}
function focusStock(code: string) { stockCode.value = code; selectedId.value = null; void nextTick(() => camera('fit')) }
function select(id: string) { selectedId.value = id }
function dateLabel(value: string | null) {
  return value ? new Intl.DateTimeFormat('ko-KR', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date(value)) : '게시 시각 미확인'
}
async function camera(action: 'fit' | 'zoomIn' | 'zoomOut') {
  try { await canvas.value?.[action]() } catch { renderError.value = '지도를 조정하지 못했어요. 목록으로도 확인할 수 있어요.' }
}
watch(days, () => { void load() })
watch(visible, value => { if (!value?.nodes.some(n => n.id === selectedId.value)) selectedId.value = null })
onMounted(() => { void load() })
onBeforeUnmount(() => { request++; disposed = true })
</script>

<template>
  <section class="mindmap view" aria-labelledby="map-heading">
    <header class="map-header">
      <div><h1 id="map-heading">연결 지도<span class="heading-dot" aria-hidden="true"></span></h1></div>
      <button class="refresh" :disabled="busy" aria-label="뉴스 연결 새로고침" title="새로고침" @click="load(true)"><span :class="{ spinning: busy }" aria-hidden="true">↻</span></button>
    </header>

    <div class="map-tools">
      <div class="search-period">
        <label class="map-search"><Icon name="search" /><span class="sr-only">연결된 이름이나 키워드 검색</span><input v-model="query" maxlength="100" type="search" placeholder="어떤 연결이 궁금하세요?" /></label>
        <div class="period" role="group" aria-label="기사 조회 기간"><button v-for="period in ([7, 30] as const)" :key="period" :aria-pressed="days === period" @click="days = period">{{ period }}일</button></div>
      </div>
      <div v-if="roots.length" class="stock-focus" role="group" aria-label="중심 종목 선택">
        <button :aria-pressed="!stockCode" @click="focusStock('')">내 종목 전체 <span>{{ roots.length }}</span></button>
        <button v-for="root in roots" :key="root.id" :aria-pressed="stockCode === root.stockCode" :title="root.stockCode ?? undefined" @click="focusStock(root.stockCode!)"><span class="stock-dot" aria-hidden="true"></span>{{ root.label }}</button>
      </div>
      <div class="type-filter" role="group" aria-label="연결 종류 필터"><button v-for="kind in kinds" :key="kind.type" :aria-pressed="shownTypes.includes(kind.type)" @click="toggleType(kind.type)"><i :style="{ background: kind.color }" aria-hidden="true"></i>{{ kind.label }}</button></div>
    </div>

    <p v-if="error" class="error-note" role="alert">{{ error }} <button :disabled="busy" @click="load(true)">다시 시도</button><span v-if="graph"> 마지막 조회 결과를 표시하고 있어요.</span></p>
    <div class="map-space" :aria-busy="busy">
      <div v-if="busy && !graph" class="map-empty" role="status"><span class="loading-orbit" aria-hidden="true"></span><h2>뉴스의 연결을 모으고 있어요</h2><p>구독한 종목의 실제 기사를 확인합니다.</p></div>
      <div v-else-if="!graph" class="map-empty"><Icon name="map" /><h2>지도를 불러올 수 없어요</h2><p>뉴스 조회 연결을 확인한 뒤 다시 시도해 주세요.</p><button class="map-action" @click="load(true)">다시 불러오기</button></div>
      <div v-else-if="!roots.length" class="map-empty"><Icon name="map" /><h2>지도 가운데 놓을 종목을 골라 주세요</h2><p>구독한 종목을 중심으로 뉴스 속 연결이 모입니다.</p><RouterLink class="map-action" to="/me/holdings">종목 연결하기</RouterLink></div>
      <template v-else-if="visible">
        <div v-if="!listMode" class="canvas-layer"><MindmapCanvas ref="canvas" :nodes="visible.nodes" :edges="visible.edges" :selected-id="selectedId" @select="select" @clear="selectedId = null" @error="renderError = '지도를 표시하지 못했어요. 목록으로도 확인할 수 있어요.'" /></div>
        <div v-else class="map-list" aria-label="중심 종목별 뉴스 연결 목록">
          <section v-for="root in visible.nodes.filter(n => n.subscribed)" :key="root.id" class="constellation-list">
            <button class="root-row" @click="select(root.id)"><strong>{{ root.label }}</strong><span>관련 기사 {{ root.articleCount }}건</span></button>
            <ul v-if="connectedNodes(visible, root.id).length"><li v-for="node in connectedNodes(visible, root.id)" :key="node.id"><button @click="select(node.id)"><span>{{ node.label }}</span><small>{{ node.subscribed ? '내 종목' : labelFor(node.type) }} · 기사 {{ node.articleCount }}건</small></button></li></ul>
            <p v-else>이 기간에 확인된 연결이 없어요.</p>
          </section>
        </div>
        <div class="map-topline"><p title="주변 연결의 원과 글자 크기는 현재 표시된 항목 사이의 상대적 중요도를 나타냅니다.">연결 {{ satellites.length }}개</p><button class="mode-switch" :aria-pressed="listMode" @click="listMode = !listMode">{{ listMode ? '지도 보기' : '목록 보기' }}</button></div>
        <p v-if="!graph.coverage.matchedArticles" class="map-hint">최근 {{ days }}일에는 연결할 기사를 찾지 못했어요.<br />종목은 중심에 두고, 새 소식을 기다리고 있어요.</p>
        <p v-else-if="!satellites.length && (query || shownTypes.length < NODE_TYPES.length || minWeight > 0)" class="map-hint">선택한 조건에 맞는 연결이 없어요.</p>
        <p v-if="renderError && !listMode" class="render-error" role="alert">{{ renderError }} <button @click="listMode = true">목록으로 확인</button></p>
        <div v-if="!listMode" class="camera" role="group" aria-label="지도 화면 조정"><button aria-label="지도 확대" @click="camera('zoomIn')">+</button><button aria-label="지도 축소" @click="camera('zoomOut')">−</button><button class="fit-button" aria-label="지도 전체 보기" @click="camera('fit')">⛶</button></div>
        <label class="importance">연결 범위<select v-model.number="minWeight" aria-label="연결 중요도 범위"><option :value="0">전체</option><option :value=".35">주요 연결</option><option :value=".65">핵심 연결</option></select></label>

        <aside v-if="selected" class="node-detail" aria-labelledby="node-heading" @keydown.esc="selectedId = null">
          <div class="detail-heading"><div><span class="node-kind">{{ selected.subscribed ? '내 종목 · 중심' : labelFor(selected.type) }}</span><h2 id="node-heading">{{ selected.label }}</h2><p>관련 기사 {{ selected.articleCount }}건<span v-if="selected.stockCode"> · {{ selected.stockCode }}</span></p></div><button class="detail-close" aria-label="선택한 연결 상세 닫기" @click="selectedId = null">×</button></div>
          <div class="detail-scroll">
            <div v-if="neighbors.length" class="neighbor-chips"><button v-for="node in neighbors" :key="node.id" @click="select(node.id)">{{ node.label }}</button></div>
            <p class="evidence-caption">같은 기사에 등장한 연결입니다.</p>
            <ul v-if="articles.length" class="evidence-list"><li v-for="article in articles" :key="article.id"><a :href="article.url" target="_blank" rel="noopener noreferrer"><span class="article-meta">{{ article.source }} <span>· {{ dateLabel(article.publishedAt) }}</span></span><strong>{{ article.title }} <span aria-hidden="true">↗</span></strong><p v-if="article.snippet">{{ article.snippet }}</p></a></li></ul>
            <p v-else class="no-evidence">선택한 기간에 확인된 기사가 없어요.</p>
          </div>
        </aside>
      </template>
    </div>
    <footer class="reel-entry">
      <p v-if="reelNotice" class="reel-notice" role="status">{{ reelNotice }}</p>
      <button class="recommended-reel" :disabled="openingReel" :aria-busy="openingReel" @click="openRecommendedReel"><Icon name="reels" />{{ openingReel ? '추천 릴스 찾는 중…' : '추천 릴스 보러가기' }}</button>
    </footer>
  </section>
</template>

<style scoped>
.mindmap { display: flex; flex-direction: column; overflow: hidden; background: #211b19; color: #f4e7d7; }
.map-header { display: flex; align-items: center; justify-content: space-between; padding: calc(20px + env(safe-area-inset-top)) 20px 14px; }
h1 { display: flex; align-items: center; gap: 9px; margin: 0; font-size: 24px; font-weight: 750; letter-spacing: -.06em; }
.heading-dot { width: 7px; height: 7px; border-radius: 50%; background: #d8b477; box-shadow: 0 0 16px #d8b43377; }
.refresh { display: grid; place-items: center; min-width: 44px; min-height: 44px; color: #dac1a2; }
.refresh span { display: block; font-size: 28px; }
.map-tools { padding: 0 16px; }
.search-period { display: flex; gap: 8px; }
.map-search { display: flex; flex: 1; align-items: center; gap: 8px; min-width: 0; padding: 0 11px; border: 1px solid #4c4038; border-radius: 12px; background: #2b2320; }
.map-search svg { flex: 0 0 17px; width: 17px; color: #c7b29f; }
.map-search input { min-width: 0; width: 100%; height: 42px; padding: 0; border: 0; background: transparent; color: #f4e7d7; font-size: 12px; outline-offset: 4px; }
.map-search input::placeholder { color: #b8a69a; }
.period { display: flex; padding: 3px; border: 1px solid #4c4038; border-radius: 12px; background: #2b2320; }
.period button { min-width: 38px; min-height: 36px; border-radius: 8px; font-size: 11px; color: #b8a69a; }
.period button[aria-pressed=true] { background: #e6c99a; color: #30221a; font-weight: 750; }
.stock-focus { display: flex; gap: 6px; overflow-x: auto; padding: 13px 0 8px; scrollbar-width: none; }
.stock-focus button { flex-shrink: 0; display: inline-flex; align-items: center; gap: 6px; min-height: 34px; padding: 0 12px; border: 1px solid #544335; border-radius: 99px; font-size: 12px; color: #d7c1a9; }
.stock-focus button[aria-pressed=true] { color: #ffe8c1; background: #5d452b; border-color: #b88d58; }
.stock-focus button > span:not(.stock-dot) { font-size: 10px; opacity: .8; }
.stock-dot { display: inline-block; width: 6px; height: 6px; flex-shrink: 0; border-radius: 50%; background: #d8b477; }
.type-filter { display: flex; gap: 2px; overflow-x: auto; padding: 0 0 7px; scrollbar-width: none; }
.type-filter button { display: inline-flex; align-items: center; justify-content: center; gap: 5px; min-height: 34px; padding: 0 8px; flex-shrink: 0; font-size: 11px; color: #dfd1c4; border-radius: 6px; }
.type-filter i { width: 6px; height: 6px; border-radius: 50%; }
.type-filter button[aria-pressed=false] { opacity: .45; text-decoration: line-through; }
.map-space { position: relative; flex: 1; min-height: 200px; overflow: hidden; border-top: 1px solid #3b302b; background: radial-gradient(circle at 50% 50%, #493a2a27, transparent 72%), radial-gradient(#a48c6b16 .7px, transparent .7px); background-size: 100% 100%, 19px 19px; }
.canvas-layer { position: absolute; inset: 0; }
.map-topline { position: absolute; top: 10px; left: 16px; right: 16px; display: flex; align-items: center; justify-content: space-between; gap: 8px; pointer-events: none; }
.map-topline p { display: flex; align-items: center; gap: 6px; margin: 0; font-size: 10px; color: #bba997; }
.mode-switch { pointer-events: auto; min-height: 34px; padding: 0 10px; border-radius: 8px; border: 1px solid #5a4b40; background: #2c2420e6; color: #f4dec1; font-size: 10px; }
.map-empty { display: flex; height: 100%; flex-direction: column; justify-content: center; align-items: center; padding: 28px; text-align: center; }
.map-empty :deep(svg) { width: 38px; height: 38px; color: #bd9868; }
.map-empty h2 { margin: 17px 0 8px; font-size: 16px; letter-spacing: -.04em; }
.map-empty p { margin: 0; color: #b8a69a; font-size: 12px; line-height: 1.7; }
.map-action { display: inline-grid; place-items: center; min-height: 42px; padding: 0 18px; margin-top: 18px; background: #ddbb88; color: #30221a; border-radius: 12px; font-size: 12px; font-weight: 750; text-decoration: none; }
.map-hint { position: absolute; top: 48px; left: 25px; right: 25px; margin: 0; color: #c4b3a4; font-size: 11px; line-height: 1.8; text-align: center; pointer-events: none; }
.camera { position: absolute; right: 14px; bottom: 15px; display: flex; flex-direction: column; padding: 3px; border: 1px solid #65513c; border-radius: 12px; background: #30261ff2; box-shadow: 0 4px 16px #0003; }
.camera button { width: 36px; min-height: 36px; color: #f4dec1; font-size: 21px; }
.camera .fit-button { font-size: 23px; border-top: 1px solid #574434; }
.importance { position: absolute; bottom: 17px; left: 16px; display: flex; align-items: center; gap: 7px; color: #c0ae9b; font-size: 10px; }
.importance select { width: 93px; min-height: 34px; padding: 0 8px; border: 1px solid #5a4b40; border-radius: 8px; color: #f1dcc3; background: #30261f; font-size: 11px; }
.reel-entry { flex-shrink: 0; display: flex; flex-wrap: wrap; justify-content: flex-end; align-items: center; gap: 8px; padding: 8px 16px; border-top: 1px solid #3b302b; }
.recommended-reel { display: inline-flex; align-items: center; justify-content: center; gap: 8px; min-height: 44px; padding: 0 14px; border-radius: 12px; background: #e6c99a; color: #30221a; font-size: 12px; font-weight: 750; }
.recommended-reel :deep(svg) { width: 18px; height: 18px; }
.reel-notice { flex-basis: 100%; margin: 0; font-size: 11px; line-height: 1.6; color: #f4c8b8; }
.error-note,.render-error { margin: 0; padding: 8px 16px; color: #f4c8b8; background: #4a2b24; font-size: 11px; line-height: 1.7; }
.error-note button,.render-error button { color: #ffe7c1; font-weight: 700; text-decoration: underline; }
.render-error { position: absolute; top: 45px; left: 14px; right: 14px; border-radius: 8px; }
.node-detail { position: absolute; inset: auto 8px 7px; z-index: 3; display: flex; flex-direction: column; max-height: min(65%, 430px); border: 1px solid #8e7356; border-radius: 18px; background: #faf0e2; color: #48301f; box-shadow: 0 -8px 40px #0006; }
.detail-heading { display: flex; justify-content: space-between; padding: 14px 16px 11px; border-bottom: 1px solid #e1d1be; }
.node-kind { font-size: 9px; font-weight: 700; color: #8a6540; }
.detail-heading h2 { margin: 2px 0 3px; font-size: 21px; letter-spacing: -.06em; }
.detail-heading p { margin: 0; font-size: 10px; color: #7c6552; }
.detail-close { align-self: start; display: grid; place-items: center; min-width: 36px; min-height: 36px; font-size: 25px; color: #87684e; }
.detail-scroll { min-height: 0; overflow-y: auto; overscroll-behavior: contain; padding: 12px 16px 16px; }
.neighbor-chips { display: flex; flex-wrap: wrap; gap: 5px; }
.neighbor-chips button { min-height: 28px; padding: 0 9px; background: #ead9c3; color: #6c4c32; border-radius: 8px; font-size: 10px; }
.evidence-caption { margin: 11px 0 4px; font-size: 10px; color: #8a705a; }
.evidence-list { margin: 0; padding: 0; list-style: none; }
.evidence-list li { padding: 12px 0; border-bottom: 1px solid #e1d1be; }
.evidence-list li:last-child { border-bottom: 0; padding-bottom: 0; }
.evidence-list a { display: block; text-decoration: none; }
.article-meta { display: block; margin-bottom: 5px; color: #7f5b39; font-size: 10px; }
.article-meta > span { color: #907861; }
.evidence-list strong { display: block; font-size: 13px; line-height: 1.6; font-weight: 700; }
.evidence-list strong span { color: #9d7044; }
.evidence-list p { margin: 6px 0 0; color: #7a6350; font-size: 11px; line-height: 1.8; }
.no-evidence { margin: 10px 0; color: #7c6552; font-size: 12px; }
.map-list { position: absolute; inset: 54px 0 60px; padding: 0 16px; overflow-y: auto; }
.constellation-list { margin-bottom: 16px; padding: 14px; border: 1px solid #654e36; border-radius: 14px; background: #2c231e; }
.root-row { display: flex; flex-direction: column; align-items: start; gap: 4px; width: 100%; padding-bottom: 10px; }
.root-row strong { color: #f2d3a1; font-size: 23px; font-weight: 750; letter-spacing: -.05em; }
.root-row span { font-size: 10px; color: #baa187; }
.constellation-list ul { margin: 0; padding: 0; list-style: none; }
.constellation-list li { border-top: 1px solid #44352a; }
.constellation-list li button { display: flex; justify-content: space-between; align-items: center; gap: 8px; width: 100%; min-height: 42px; text-align: left; font-size: 13px; }
.constellation-list small { flex-shrink: 0; color: #b8a18a; font-size: 9px; }
.constellation-list > p { margin: 4px 0 0; color: #b8a18a; font-size: 11px; }
.loading-orbit { width: 30px; height: 30px; border: 1px solid #756044; border-top-color: #e6c99a; border-radius: 50%; animation: spin 1.3s linear infinite; }
.spinning { animation: spin 1.3s linear infinite; }
button:focus-visible,a:focus-visible,input:focus-visible,select:focus-visible { outline: 2px solid #d8b477; outline-offset: 3px; }
button:disabled { opacity: .45; cursor: wait; }
@keyframes spin { to { transform: rotate(360deg); } }
@media (max-height: 720px) { .map-header { padding-top: calc(12px + env(safe-area-inset-top)); padding-bottom: 10px; } .stock-focus { padding-top: 8px; } }
@media (prefers-reduced-motion: reduce) { .loading-orbit,.spinning { animation: none; } }
</style>
