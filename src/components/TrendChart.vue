<script setup lang="ts">
import { computed, ref } from 'vue'
import { formatPct } from '@/lib/format'
import { clock, linePath, nearestIndex, pctTicks, sessionRange, shortDay, type ThemeTrend } from '@/lib/trend'

/** 테마 추이 그래프. today: 테마와 시장 전체 두 선, daily: 날마다 등락 막대. 누르거나 화살표 키로 값을 읽는다. */
const props = defineProps<{ trend: ThemeTrend; name: string; mode: 'today' | 'daily' }>()

const W = 360, H = 212, L = 38, R = 10, T = 10, B = 24
const picked = ref<number | null>(null)

const points = computed(() => props.trend.intraday)
const days = computed(() => props.trend.daily)
const count = computed(() => (props.mode === 'today' ? points.value.length : days.value.length))
const active = computed(() => (picked.value !== null && picked.value < count.value ? picked.value : count.value - 1))

const ticks = computed(() => pctTicks(props.mode === 'today'
  ? points.value.flatMap((p) => (p.marketPct === null ? [p.avgPct] : [p.avgPct, p.marketPct]))
  : days.value.map((d) => d.avgPct)))
const y = (v: number) => {
  const lo = ticks.value[0]!, hi = ticks.value.at(-1)!
  return T + ((hi - v) / (hi - lo)) * (H - T - B)
}
const tickText = (v: number) => (v === 0 ? '0%' : `${v > 0 ? '+' : '−'}${Math.abs(v)}%`)

const range = computed(() => sessionRange(props.trend.tradingDate ?? '1970-01-01', points.value))
const x = (at: number) => L + ((at - range.value[0]) / (range.value[1] - range.value[0])) * (W - L - R)
const theme = computed(() => linePath(points.value, (p) => p.avgPct, x, y))
const market = computed(() => linePath(points.value, (p) => p.marketPct, x, y))
const hours = computed(() => ['09:00', '11:00', '13:00', '15:00'].map((t) => ({ t, x: x(Date.parse(`${props.trend.tradingDate}T${t}:00+09:00`)) })))

const slot = computed(() => (W - L - R) / Math.max(days.value.length, 7))   // 며칠뿐이어도 막대가 넓어지지 않게
const bars = computed(() => days.value.map((d, i) => {
  const w = Math.min(24, slot.value - 2), zero = y(0), tip = y(d.avgPct), up = d.avgPct >= 0
  const h = Math.max(Math.abs(tip - zero), 1), r = Math.min(4, h, w / 2), left = L + slot.value * i + (slot.value - w) / 2
  const s = up ? -1 : 1
  return { left, w, up, mid: left + w / 2,
    d: `M${left} ${zero}v${s * (h - r)}q0 ${s * r} ${r} ${s * r}h${w - 2 * r}q${r} 0 ${r} ${-s * r}v${-s * (h - r)}z` }
}))
const dayLabels = computed(() => {
  const every = Math.ceil(days.value.length / 6) || 1
  return days.value.map((d, i) => ({ i, text: shortDay(d.day) })).filter(({ i }) => (days.value.length - 1 - i) % every === 0)
})

const reading = computed(() => {
  const i = active.value
  if (i < 0) return null
  const p = props.mode === 'today' ? points.value[i]! : days.value[i]!
  return { when: 'at' in p ? clock(p.at) : shortDay(p.day), theme: p.avgPct, market: p.marketPct }
})
const label = computed(() => `${props.name} ${props.mode === 'today' ? '오늘 흐름' : '일별 등락'} 그래프. `
  + (reading.value ? `${reading.value.when} ${formatPct(reading.value.theme)}` : '') + (props.mode === 'today' && reading.value?.market != null ? `, 시장 전체 ${formatPct(reading.value.market)}` : ''))

function point(e: PointerEvent) {
  const box = (e.currentTarget as SVGElement).getBoundingClientRect()
  const px = ((e.clientX - box.left) / box.width) * W
  picked.value = props.mode === 'today'
    ? nearestIndex(points.value, range.value[0] + ((px - L) / (W - L - R)) * (range.value[1] - range.value[0]))
    : Math.min(days.value.length - 1, Math.max(0, Math.floor((px - L) / slot.value)))
}
function key(e: KeyboardEvent) {
  const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key]
  if (step === undefined) return
  e.preventDefault()
  picked.value = Math.min(count.value - 1, Math.max(0, active.value + step))
}
</script>

<template>
  <figure class="trend">
    <p v-if="reading" class="reading" aria-hidden="true">
      <span class="when num">{{ reading.when }}</span>
      <span class="item"><i v-if="mode === 'today'" class="key theme"></i><strong class="num">{{ formatPct(reading.theme) }}</strong> {{ name }}</span>
      <span v-if="reading.market !== null" class="item">
        <i v-if="mode === 'today'" class="key market"></i><strong class="num">{{ formatPct(reading.market) }}</strong> 시장 전체
      </span>
    </p>
    <svg
      :viewBox="`0 0 ${W} ${H}`" role="img" :aria-label="label" tabindex="0"
      @pointerdown="point" @pointermove="point" @pointerleave="picked = null" @keydown="key"
    >
      <g v-for="t in ticks" :key="t">
        <line :x1="L" :x2="W - R" :y1="y(t)" :y2="y(t)" :class="t === 0 ? 'zero' : 'grid'" />
        <text :x="L - 6" :y="y(t) + 3.5" text-anchor="end">{{ tickText(t) }}</text>
      </g>
      <template v-if="mode === 'today'">
        <text v-for="h in hours" :key="h.t" :x="h.x" :y="H - 6" :text-anchor="h.t === '09:00' ? 'start' : 'middle'">{{ h.t }}</text>
        <line v-if="active >= 0" class="cross" :x1="x(points[active]!.at)" :x2="x(points[active]!.at)" :y1="T" :y2="H - B" />
        <path class="line market" :d="market" />
        <path class="line theme" :d="theme" />
        <template v-if="active >= 0">
          <circle v-if="points[active]!.marketPct !== null" class="dot market" :cx="x(points[active]!.at)" :cy="y(points[active]!.marketPct!)" r="4" />
          <circle class="dot theme" :cx="x(points[active]!.at)" :cy="y(points[active]!.avgPct)" r="4.5" />
        </template>
      </template>
      <template v-else>
        <path v-for="(b, i) in bars" :key="i" :d="b.d" :class="['bar', b.up ? 'up' : 'down', { dim: picked !== null && i !== active }]" />
        <text v-for="d in dayLabels" :key="d.i" :x="bars[d.i]!.mid" :y="H - 6" text-anchor="middle">{{ d.text }}</text>
      </template>
    </svg>
    <details>
      <summary>표로 보기</summary>
      <div class="table">
        <table>
          <thead><tr><th scope="col">{{ mode === 'today' ? '시각' : '날짜' }}</th><th scope="col">{{ name }}</th><th scope="col">시장 전체</th></tr></thead>
          <tbody v-if="mode === 'today'">
            <tr v-for="p in [...points].reverse()" :key="p.at"><td>{{ clock(p.at) }}</td><td>{{ formatPct(p.avgPct) }}</td><td>{{ p.marketPct === null ? '—' : formatPct(p.marketPct) }}</td></tr>
          </tbody>
          <tbody v-else>
            <tr v-for="d in [...days].reverse()" :key="d.day"><td>{{ shortDay(d.day) }}</td><td>{{ formatPct(d.avgPct) }}</td><td>{{ d.marketPct === null ? '—' : formatPct(d.marketPct) }}</td></tr>
          </tbody>
        </table>
      </div>
    </details>
  </figure>
</template>

<style scoped>
.trend { --series-theme: #b8621b; --series-market: #008a78; margin: 0; }
.reading { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 12px; margin: 0 0 6px; font-size: 12px; color: var(--muted); }
.reading strong { color: var(--text); font-size: 14px; }
.item { display: inline-flex; align-items: center; gap: 5px; }
.key { width: 14px; height: 2px; border-radius: 1px; }
.key.theme { background: var(--series-theme); }
.key.market { background: var(--series-market); }
svg { display: block; width: 100%; height: auto; touch-action: pan-y; cursor: crosshair; }
svg:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; border-radius: 6px; }
text { fill: var(--muted); font-size: 10.5px; font-variant-numeric: tabular-nums; }
.grid { stroke: var(--line); stroke-width: 1; }
.zero, .cross { stroke: var(--muted); stroke-width: 1; opacity: 0.55; }
.line { fill: none; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
.line.theme { stroke: var(--series-theme); }
.line.market { stroke: var(--series-market); }
.dot { stroke: var(--bg-raised); stroke-width: 2; }
.dot.theme { fill: var(--series-theme); }
.dot.market { fill: var(--series-market); }
.bar.up { fill: var(--up); }
.bar.down { fill: var(--down); }
.bar.dim { opacity: 0.55; }
details { margin-top: 8px; font-size: 12px; color: var(--muted); }
summary { padding: 6px 0; cursor: pointer; }
.table { max-height: 220px; overflow-y: auto; }
table { width: 100%; border-collapse: collapse; font-variant-numeric: tabular-nums; }
th, td { padding: 5px 4px; border-bottom: 1px solid var(--line); text-align: right; font-weight: 500; }
th:first-child, td:first-child { text-align: left; }
td { color: var(--text); }
</style>
