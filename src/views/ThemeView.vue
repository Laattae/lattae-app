<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { marketClient } from '@/api/market'
import BrewStatus from '@/components/BrewStatus.vue'
import ChangePct from '@/components/ChangePct.vue'
import Disclaimer from '@/components/Disclaimer.vue'
import Icon from '@/components/Icon.vue'
import TrendChart from '@/components/TrendChart.vue'
import { asOfLabel, breadth, trendLabel, type MarketGroup } from '@/lib/theme-status'
import { shortDay, type ThemeTrend } from '@/lib/trend'

const route = useRoute()
const router = useRouter()
const key = typeof route.params.key === 'string' ? route.params.key : ''
const name = key.replace(/^(sector|theme):/, '')
const group = ref<MarketGroup | null>(null)
const trend = ref<ThemeTrend | null>(null)
const failed = ref(false)
const mode = ref<'today' | 'daily'>('today')

const today = computed(() => new Date(Date.now() + 9 * 3_600_000).toISOString().slice(0, 10))
const dayTab = computed(() => {
  const day = trend.value?.tradingDate
  return !day || day === today.value ? '오늘' : shortDay(day)
})
const empty = computed(() => !!trend.value && !(mode.value === 'today' ? trend.value.intraday : trend.value.daily).length)

async function load() {
  failed.value = false
  try {
    // 현황을 못 받아도 그래프는 보여 준다
    const [history, groups] = await Promise.all([marketClient.history(key), marketClient.groups().catch(() => null)])
    trend.value = history
    group.value = groups?.groups.find((g) => g.key === key) ?? null
  } catch {
    failed.value = true
  }
}
onMounted(load)
</script>

<template>
  <div class="view">
    <header class="bar">
      <button type="button" class="icon-btn" aria-label="뒤로" @click="router.back()"><Icon name="back" /></button>
      <h1>{{ name }}</h1>
    </header>
    <p v-if="failed" class="note pad" role="alert">
      테마 추이를 불러오지 못했습니다.
      <button type="button" class="text-btn" @click="load">다시 시도</button>
    </p>
    <BrewStatus v-else-if="!trend" kind="espresso" />
    <div v-else class="body">
      <section v-if="group" class="now">
        <ChangePct :value="group.avgPct" size="lg" />
        <p class="note">{{ trendLabel(group) }} · 상승 {{ breadth(group).up }} · 보합 {{ breadth(group).flat }} · 하락 {{ breadth(group).down }}</p>
        <p class="note">구성 종목 평균 등락률 · {{ asOfLabel(group.asOf) }}</p>
      </section>
      <section class="panel" aria-label="추이">
        <div class="tabs" role="group" aria-label="기간">
          <button type="button" :aria-pressed="mode === 'today'" @click="mode = 'today'">{{ dayTab }}</button>
          <button type="button" :aria-pressed="mode === 'daily'" @click="mode = 'daily'">일별</button>
        </div>
        <p v-if="empty" class="note">아직 기록된 체결이 없습니다.</p>
        <TrendChart v-else :key="mode" :trend="trend" :name="name" :mode="mode" />
        <p v-if="mode === 'daily' && trend.daily.length" class="note small">{{ shortDay(trend.daily[0]!.day) }}부터 기록했습니다. 최근 30거래일까지 보여 드립니다.</p>
      </section>
      <section v-if="group && (group.leadersUp.length || group.leadersDown.length)" class="leaders">
        <h2>많이 움직인 종목</h2>
        <ul>
          <li v-for="s in [...group.leadersUp.filter((x) => x.changePct > 0), ...group.leadersDown.filter((x) => x.changePct < 0).reverse()]" :key="s.code">
            <span>{{ s.name }}</span><ChangePct :value="s.changePct" />
          </li>
        </ul>
      </section>
    </div>
    <Disclaimer />
  </div>
</template>

<style scoped>
.pad { padding: 0 16px; }
.body { display: flex; flex-direction: column; gap: 20px; padding: 4px 16px 16px; }
p, h2 { margin: 0; }
.panel { padding: 14px; border: 1px solid var(--line); border-radius: 14px; background: var(--bg-raised); }
.tabs { display: flex; gap: 6px; margin-bottom: 12px; }
.tabs button { padding: 7px 14px; border: 1px solid var(--line); border-radius: 999px; background: transparent; color: var(--text); font: inherit; font-size: 13px; cursor: pointer; }
.tabs button[aria-pressed='true'] { border-color: var(--accent); background: var(--accent); font-weight: 700; }
.small { font-size: 11px; }
.leaders h2 { margin-bottom: 6px; font-size: 1rem; }
.leaders ul { margin: 0; padding: 0; list-style: none; }
.leaders li { display: flex; justify-content: space-between; gap: 12px; padding: 9px 0; border-bottom: 1px solid var(--line); }
</style>
