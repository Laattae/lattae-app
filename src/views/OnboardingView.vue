<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { getAlertTargets, getPortfolio, getStocks, savePortfolio, searchStocks } from '@/api/lattae'
import Disclaimer from '@/components/Disclaimer.vue'
import Icon from '@/components/Icon.vue'
import { offerGuide } from '@/lib/install'
import { buildPortfolio, needsHomeScreen, POPULAR_CODES, submitLabel, togglePick, type Pick } from '@/lib/onboarding'
import { resumePush } from '@/lib/push'
import type { Portfolio, Stock } from '@/types'
import { stockDisplayName } from '@/lib/stock-name'

// 회원가입 직후 화면: 지켜볼 종목을 고른다. 비중 · 키워드는 묻지 않는다(종목 연결 · 홈 관심 테마에서 고친다)
const router = useRouter()
const query = ref(''), results = ref<Stock[]>([]), popular = ref<Stock[]>([])
const picks = ref<Pick[]>([]), existing = ref<Portfolio | null>(null)
const notify = ref(true), saving = ref(false), error = ref(''), searchError = ref('')
const editing = computed(() => existing.value !== null)
const homeScreenFirst = needsHomeScreen(navigator.userAgent, window.matchMedia?.('(display-mode: standalone)').matches ?? false)
const label = computed(() => submitLabel(picks.value.length, editing.value))
const picked = (code: string) => picks.value.some((p) => p.code === code)
const suggestions = computed(() => popular.value.filter((s) => !picked(s.code)))
let searchRequest = 0

async function search() {
  const request = ++searchRequest
  searchError.value = ''
  if (!query.value.trim()) { results.value = []; return }
  try {
    const found = await searchStocks(query.value)
    if (request === searchRequest) results.value = found
  } catch {
    if (request === searchRequest) { results.value = []; searchError.value = '검색하지 못했습니다. 다시 입력해 주세요.' }
  }
}

function toggle(stock: Pick) {
  picks.value = togglePick(picks.value, { code: stock.code, name: stock.name, alertMonitored: stock.alertMonitored })
  query.value = ''
  results.value = []
}

async function askPermission(): Promise<boolean> {
  if (!notify.value || homeScreenFirst || !('Notification' in window)) return false
  if (Notification.permission === 'granted') return true
  return (await Notification.requestPermission()) === 'granted'
}

async function save() {
  if (!picks.value.length || saving.value) return
  saving.value = true
  error.value = ''
  try {
    // 알림 권한은 버튼을 누른 이 순간에만 물을 수 있다(브라우저 규칙)
    const allowed = await askPermission()
    const portfolio = buildPortfolio(picks.value, existing.value, allowed || (editing.value && existing.value!.notificationsEnabled))
    await savePortfolio(portfolio)
    if (portfolio.notificationsEnabled) void resumePush(await getAlertTargets(portfolio))
    await router.push('/home')
    if (!editing.value) offerGuide()   // 처음 고른 직후에만 휴대폰 앱 설치를 안내한다
  } catch {
    error.value = '저장하지 못했습니다. 다시 눌러 주세요.'
  } finally {
    saving.value = false
  }
}

onMounted(async () => {
  try {
    popular.value = await getStocks(POPULAR_CODES)
  } catch { /* 많이 찾는 종목이 없어도 검색으로 고른다 */ }
  try {
    const mine = await getPortfolio()
    if (!mine) return
    existing.value = mine
    const names = new Map((await getStocks(mine.holdings.map((h) => h.code))).map((s) => [s.code, s]))
    picks.value = mine.holdings.map((h) => ({ code: h.code, name: stockDisplayName(h.code, names.get(h.code)?.name),
      alertMonitored: names.get(h.code)?.alertMonitored }))
  } catch {
    error.value = '저장된 종목을 불러오지 못했습니다.'
  }
})
</script>

<template>
  <div class="view onboarding">
    <header class="bar">
      <h1 class="mark">라떼</h1>
      <span class="grow"></span>
      <RouterLink v-if="editing" class="text-btn" to="/home">홈</RouterLink>
    </header>

    <form class="body" @submit.prevent="save">
      <div class="hero">
        <h2>지켜볼 종목을 골라 주세요</h2>
        <p>크게 움직이면 이유와 함께 알려 드려요.</p>
      </div>

      <label class="finder">
        <Icon name="search" />
        <span class="sr-only">종목 검색</span>
        <input v-model="query" type="search" placeholder="종목명이나 코드" autocomplete="off" enterkeyhint="search" @input="search" />
      </label>

      <ul v-if="results.length" class="results" aria-label="검색 결과">
        <li v-for="stock in results" :key="stock.code">
          <button type="button" :aria-pressed="picked(stock.code)" @click="toggle(stock)">
            <span class="name">{{ stock.name }}</span>
            <span class="code">{{ stock.code }}</span>
            <span v-if="stock.alertMonitored === false" class="tag" title="실시간 감시 대상이 아니라 급변 알림이 오지 않습니다">알림 없음</span>
            <span class="plus" aria-hidden="true">{{ picked(stock.code) ? '✓' : '+' }}</span>
          </button>
        </li>
      </ul>
      <p v-else-if="searchError" class="note" role="alert">{{ searchError }}</p>
      <p v-else-if="query.trim()" class="note" role="status">찾는 종목이 없습니다.</p>

      <section v-if="!query.trim() && suggestions.length" class="quick" aria-labelledby="quick-title">
        <h3 id="quick-title">많이 찾는 종목</h3>
        <div class="chips">
          <button v-for="stock in suggestions" :key="stock.code" type="button" @click="toggle(stock)">
            <span aria-hidden="true">+</span> {{ stock.name }}
          </button>
        </div>
      </section>

      <section v-if="picks.length" class="picked" aria-labelledby="picked-title">
        <h3 id="picked-title">고른 종목 <span class="num">{{ picks.length }}</span></h3>
        <TransitionGroup name="list" tag="ul">
          <li v-for="p in picks" :key="p.code">
            <span class="name">{{ p.name }}</span>
            <span v-if="p.alertMonitored === false" class="tag">알림 없음</span>
            <button type="button" class="remove" :aria-label="`${p.name} 빼기`" @click="toggle(p)">×</button>
          </li>
        </TransitionGroup>
      </section>

      <div class="dock">
        <label v-if="!homeScreenFirst" class="notify">
          <input v-model="notify" type="checkbox" />
          <span>급변 알림 받기</span>
        </label>
        <p v-else class="note">알림은 휴대폰 앱으로 설치한 뒤 켤 수 있어요.</p>
        <p v-if="error" class="error" role="alert">{{ error }}</p>
        <button type="submit" class="primary" :disabled="!picks.length || saving">
          {{ saving ? '저장하는 중' : label }}
        </button>
      </div>
    </form>
    <Disclaimer />
  </div>
</template>

<style scoped>
.onboarding .bar {
  border-bottom: 0;
}

.body {
  display: flex;
  flex-direction: column;
  gap: 16px;
  padding: 4px 16px 0;
}

.hero h2 {
  margin: 8px 0 6px;
  font-size: 26px;
  font-weight: 750;
  letter-spacing: -0.04em;
  line-height: 1.2;
}

.hero p {
  margin: 0;
  color: var(--muted);
  font-size: 15px;
}

.finder {
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 52px;
  padding: 0 14px;
  border: 1.5px solid var(--line);
  border-radius: 14px;
  background: var(--bg-raised);
  color: var(--muted);
}

.finder:focus-within {
  border-color: var(--text);
}

.finder input {
  flex: 1;
  min-width: 0;
  min-height: 48px;
  border: 0;
  background: transparent;
  color: var(--text);
  font-size: 16px;
}

.finder input:focus {
  outline: none;
}

.results,
.picked ul {
  margin: 0;
  padding: 0;
  list-style: none;
}

.results button {
  display: flex;
  width: 100%;
  align-items: center;
  gap: 8px;
  min-height: 52px;
  padding: 0 4px;
  border-bottom: 1px solid var(--line);
  text-align: left;
}

.results .name,
.picked .name {
  font-weight: 700;
}

.code {
  color: var(--muted);
  font-size: 12px;
}

.plus {
  margin-left: auto;
  font-size: 20px;
  font-weight: 700;
}

.results button[aria-pressed='true'] .plus {
  color: var(--up);
}

.tag {
  padding: 1px 6px;
  border-radius: 999px;
  background: var(--line);
  color: var(--muted);
  font-size: 11px;
  font-weight: 650;
}

h3 {
  margin: 0 0 8px;
  color: var(--muted);
  font-size: 13px;
  font-weight: 700;
}

.chips {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.chips button {
  min-height: 38px;
  padding: 0 14px;
  border: 1px solid var(--line);
  border-radius: 999px;
  background: var(--bg-raised);
  font-weight: 650;
  transition: transform 0.16s var(--ease-press);
}

.chips button:active {
  transform: scale(0.96);
}

.picked li {
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 48px;
  border-bottom: 1px solid var(--line);
}

.remove {
  display: grid;
  width: 36px;
  height: 36px;
  margin-left: auto;
  place-items: center;
  border-radius: 50%;
  color: var(--muted);
  font-size: 20px;
}

/* 버튼은 화면 아래에 붙어 있다: 고르는 내내 다음 할 일(몇 개 지켜보기)이 보인다 */
.dock {
  position: sticky;
  bottom: 0;
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin: 8px -16px 0;
  padding: 12px 16px calc(12px + env(safe-area-inset-bottom));
  background: linear-gradient(to top, var(--bg) 78%, rgb(247 235 218 / 0%));
}

.notify {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 14px;
  font-weight: 650;
}

.notify input {
  width: 20px;
  height: 20px;
  accent-color: var(--text);
}

.primary {
  width: 100%;
  min-height: 52px;
  font-size: 16px;
}

.note,
.error {
  margin: 0;
}

.error {
  font-weight: 700;
}
</style>
