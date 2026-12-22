<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { savePortfolio } from '@/api/lattae'
import { marketClient } from '@/api/market'
import ChangePct from '@/components/ChangePct.vue'
import { formatPct } from '@/lib/format'
import { stockDisplayName } from '@/lib/stock-name'
import {
  asOfLabel, breadth, groupsForKeyword, investorFlowRows, pickHeldGroups, pickSelectedGroups, toggleGroupKeyword, trendLabel,
  type MarketGroup, type MarketGroups,
} from '@/lib/theme-status'
import type { Portfolio } from '@/types'

type Mode = 'held' | 'picked'
const MODE_KEY = 'lattae-theme-mode'
const LIMIT = 4

const props = defineProps<{ portfolio: Portfolio; refreshToken: number }>()
const emit = defineEmits<{ saved: [portfolio: Portfolio] }>()

const data = ref<MarketGroups | null>(null)
const failed = ref(false)
const stored = localStorage.getItem(MODE_KEY)
const mode = ref<Mode>(stored === 'held' || stored === 'picked' ? stored : props.portfolio.holdings.length ? 'held' : 'picked')
const expanded = ref(false)
const editing = ref(false)
const saving = ref(false)
const saveError = ref('')

const codes = computed(() => props.portfolio.holdings.map((h) => h.code))
const groups = computed(() => data.value?.groups ?? [])
const held = computed(() => pickHeldGroups(groups.value, codes.value))
const picked = computed(() => pickSelectedGroups(groups.value, props.portfolio.keywords))
const rows = computed(() => mode.value === 'held'
  ? held.value.map((x) => x.group)
  : picked.value)
const shown = computed(() => (expanded.value ? rows.value : rows.value.slice(0, LIMIT)))
const choices = computed(() => [...groups.value].sort((a, b) => Number(b.kind === 'theme') - Number(a.kind === 'theme')))
const asOf = computed(() => asOfLabel(data.value?.asOf ?? null))

function isPicked(g: MarketGroup) {
  return props.portfolio.keywords.some((k) => groupsForKeyword(groups.value, k).includes(g.key))
}

function setMode(next: Mode) {
  mode.value = next
  expanded.value = false
  editing.value = false
  localStorage.setItem(MODE_KEY, next)
}

async function load(fresh = false) {
  failed.value = false
  try {
    data.value = await marketClient.groups(fresh)
  } catch {
    failed.value = true
  }
}

async function toggle(g: MarketGroup) {
  if (saving.value) return
  saving.value = true
  saveError.value = ''
  const next: Portfolio = { ...props.portfolio, keywords: toggleGroupKeyword(groups.value, props.portfolio.keywords, g) }
  try {
    await savePortfolio(next)
    emit('saved', next)
  } catch {
    saveError.value = '관심 테마를 저장하지 못했습니다. 다시 시도해 주세요.'
  } finally {
    saving.value = false
  }
}

function leaderOf(g: MarketGroup) {
  const list = g.avgPct >= 0 ? g.leadersUp : g.leadersDown
  return list[0] ?? null
}

function share(n: number, g: MarketGroup) {
  return g.live ? `${(n / g.live) * 100}%` : '0%'
}

watch(() => props.refreshToken, () => { void load(true) })
onMounted(() => { void load() })
</script>

<template>
  <section class="card themes" aria-labelledby="themes-title">
    <header class="card-head">
      <h2 id="themes-title">관심 테마 현황</h2>
      <p v-if="asOf" class="fresh">{{ asOf }}</p>
    </header>

    <div class="modes" role="group" aria-label="테마 고르는 기준">
      <button type="button" :aria-pressed="mode === 'held'" @click="setMode('held')">내 종목 기반</button>
      <button type="button" :aria-pressed="mode === 'picked'" @click="setMode('picked')">선택한 테마</button>
    </div>

    <p v-if="data && data.marketPct !== null" class="market">
      시장 전체 <ChangePct :value="data.marketPct" />
    </p>

    <p v-if="failed" class="note" role="alert">
      테마 현황을 불러오지 못했습니다.
      <button type="button" class="text-btn" @click="load(true)">다시 시도</button>
    </p>
    <p v-else-if="!data" class="note" role="status">테마 현황을 불러오는 중입니다.</p>
    <p v-else-if="!groups.length" class="note">아직 계산된 업종 · 테마 현황이 없습니다.</p>

    <template v-else>
      <p v-if="mode === 'held' && !codes.length" class="note">
        <RouterLink to="/me/holdings">종목을 추가</RouterLink>하면 그 종목이 속한 업종 · 테마를 보여 드립니다.
      </p>
      <p v-else-if="mode === 'held' && !rows.length" class="note">내 종목이 속한 업종 · 테마가 아직 없습니다.</p>
      <p v-else-if="mode === 'picked' && !rows.length && !editing" class="note">고른 테마가 없습니다.</p>

      <ul v-if="rows.length" class="rows">
        <li v-for="group in shown" :key="group.key" class="row">
          <div class="top">
            <span class="kind" :data-kind="group.kind">{{ group.kind === 'theme' ? '테마' : '업종' }}</span>
            <h3><RouterLink :to="{ name: 'theme', params: { key: group.key } }" :aria-label="`${group.name} 추이 그래프 보기`">{{ group.name }} <span class="go" aria-hidden="true">›</span></RouterLink></h3>
            <ChangePct class="avg" :value="group.avgPct" />
          </div>
          <div
            class="meter"
            role="img"
            :aria-label="`체결 ${group.live}종목 중 상승 ${breadth(group).up}, 보합 ${breadth(group).flat}, 하락 ${breadth(group).down}`"
          >
            <span v-if="breadth(group).up" class="seg up" :style="{ flexBasis: share(breadth(group).up, group) }"></span>
            <span v-if="breadth(group).flat" class="seg flat" :style="{ flexBasis: share(breadth(group).flat, group) }"></span>
            <span v-if="breadth(group).down" class="seg down" :style="{ flexBasis: share(breadth(group).down, group) }"></span>
          </div>
          <p class="facts">
            <span class="trend">{{ trendLabel(group) }}</span>
            <span>상승 {{ breadth(group).up }} · 보합 {{ breadth(group).flat }} · 하락 {{ breadth(group).down }}</span>
            <span>시장 대비 {{ formatPct(group.relPct).replace('%', '%p') }}</span>
            <span>5분 {{ formatPct(group.avg5mPct).replace('%', '%p') }}</span>
          </p>
          <div v-if="mode === 'held'" class="investor-flow" aria-label="개인 기관 외국인 당일 순매수">
            <p class="flow-label">당일 순매수 <span>· 억원</span><span v-if="group.investorFlow?.status === 'available' && group.investorFlow.provisional"> · 잠정</span></p>
            <div class="flow-values"><div v-for="flow in investorFlowRows(group.investorFlow)" :key="flow.label" class="flow-value"><span>{{ flow.label }}</span><strong :class="flow.direction"><span v-if="flow.direction === 'up' || flow.direction === 'down'" aria-hidden="true">{{ flow.direction === 'up' ? '↑' : '↓' }}</span>{{ flow.value }}</strong></div></div>
          </div>
          <p v-else-if="leaderOf(group)" class="mine">
            <span class="lead">{{ group.avgPct >= 0 ? '상승 1위' : '하락 1위' }}</span>
            <span class="stock">{{ stockDisplayName(leaderOf(group)!.code, leaderOf(group)!.name) }} <ChangePct :value="leaderOf(group)!.changePct" /></span>
          </p>
        </li>
      </ul>

      <div class="actions">
        <button v-if="rows.length > LIMIT" type="button" class="text-btn" @click="expanded = !expanded">
          {{ expanded ? '접기' : `${rows.length - LIMIT}개 더 보기` }}
        </button>
        <button v-if="mode === 'picked'" type="button" class="text-btn" :aria-expanded="editing" @click="editing = !editing">
          {{ editing ? '고르기 닫기' : '테마 고르기' }}
        </button>
      </div>

      <div v-if="mode === 'picked' && editing" class="picker" role="group" aria-label="관심 테마 고르기">
        <button
          v-for="g in choices"
          :key="g.key"
          type="button"
          class="choice"
          :aria-pressed="isPicked(g)"
          :disabled="saving"
          @click="toggle(g)"
        >
          {{ g.name }}
        </button>
        <p v-if="saveError" class="note" role="alert">{{ saveError }}</p>
        <p class="note">고른 테마는 관심 키워드로 저장되어 피드 추천에도 쓰입니다.</p>
      </div>
    </template>
  </section>
</template>

<style scoped>
.investor-flow { margin-top: 12px; padding-top: 10px; border-top: 1px solid var(--line); }
.flow-label { margin: 0 0 7px; font-size: 10px; font-weight: 650; color: var(--muted); }
.flow-label span { font-weight: 450; }
.flow-values { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; }
.flow-value { display: flex; flex-direction: column; gap: 3px; min-width: 0; }
.flow-value > span { font-size: 10px; color: var(--muted); }
.flow-value strong { font-size: 13px; font-weight: 700; font-variant-numeric: tabular-nums; letter-spacing: -.04em; overflow-wrap: anywhere; }
.flow-value strong > span { margin-right: 2px; font-size: 11px; }
.flow-value .up { color: var(--up); }.flow-value .down { color: var(--down); }
.flow-value .flat { color: var(--text); }.flow-value .unknown { color: var(--muted); font-size: 12px; font-weight: 500; }
.card {
  padding: 16px 16px 8px;
  border-radius: 18px;
  background: var(--bg-raised);
  box-shadow: 0 8px 24px rgb(74 44 29 / 8%);
}

.card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.card-head h2 { margin: 0; font-size: 16px; }

.fresh,
.market,
.facts,
.live,
.note {
  margin: 0;
  color: var(--muted);
  font-size: 12px;
}

.modes {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 4px;
  margin: 12px 0 8px;
  padding: 3px;
  border-radius: 999px;
  background: var(--bg);
}

.modes button {
  min-height: 32px;
  border: 0;
  border-radius: 999px;
  background: transparent;
  color: var(--muted);
  font-size: 13px;
  font-weight: 700;
}

.modes button[aria-pressed='true'] {
  background: var(--bg-raised);
  color: var(--text);
  box-shadow: 0 1px 4px rgb(74 44 29 / 14%);
}

.market { margin-bottom: 4px; }
.market :deep(.chg) { font-weight: 700; }

.rows {
  margin: 0;
  padding: 0;
  list-style: none;
}

.row { padding: 12px 0; }
.row + .row { border-top: 1px solid var(--line); }

.top {
  display: flex;
  align-items: center;
  gap: 6px;
}

.top h3 {
  flex: 1;
  min-width: 0;
  margin: 0;
  overflow: hidden;
  font-size: 15px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.kind {
  padding: 1px 6px;
  border-radius: 999px;
  background: var(--bg);
  color: var(--muted);
  font-size: 11px;
  font-weight: 750;
}

.kind[data-kind='theme'] {
  background: rgb(217 168 108 / 24%);
  color: var(--text);
}

.avg { font-size: 16px; font-weight: 750; }

/* 체결 종목의 상승 · 보합 · 하락 비율. 칸 사이 2px, 양끝 둥글게. 숫자는 아래 줄에 글자로 있다 */
.meter {
  display: flex;
  gap: 2px;
  height: 8px;
  margin: 8px 0 6px;
  overflow: hidden;
  border-radius: 4px;
  background: var(--bg);
}

.seg { flex-grow: 0; flex-shrink: 1; min-width: 4px; }
.seg:first-child { border-radius: 4px 0 0 4px; }
.seg:last-child { border-radius: 0 4px 4px 0; }
.seg:only-child { border-radius: 4px; }
.seg.up { background: var(--up); }
.seg.flat { background: #c9b49c; }
.seg.down { background: var(--down); }

.facts {
  display: flex;
  flex-wrap: wrap;
  gap: 2px 10px;
}

.trend { color: var(--text); font-weight: 700; }

.mine {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px 10px;
  margin: 6px 0 0;
  font-size: 13px;
}

.lead {
  color: var(--muted);
  font-size: 12px;
  font-weight: 700;
}

.stock { white-space: nowrap; }

.live { margin-top: 4px; }

.actions {
  display: flex;
  justify-content: flex-end;
  gap: 4px;
}

.picker {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  padding: 4px 0 10px;
}

.choice {
  min-height: 32px;
  padding: 0 12px;
  border: 1px solid var(--line);
  border-radius: 999px;
  background: transparent;
  color: var(--text);
  font-size: 13px;
  font-weight: 650;
}

.choice[aria-pressed='true'] {
  border-color: var(--accent);
  background: var(--accent);
  color: #4a2c1d;
}

.choice:disabled { opacity: 0.6; }

.picker .note { flex-basis: 100%; }
.row { position: relative; }
/* 카드 어디를 눌러도 추이로 간다 */
.row h3 a { color: inherit; text-decoration: none; }
.row h3 a::after { content: ''; position: absolute; inset: 0; }
.go { color: var(--muted); }
</style>
