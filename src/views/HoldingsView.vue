<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { getAlertTargets, getPortfolio, getStocks, savePortfolio, searchStocks } from '@/api/lattae'
import { resumePush } from '@/lib/push'
import BrewStatus from '@/components/BrewStatus.vue'
import ConnectionMap from '@/components/ConnectionMap.vue'
import Icon from '@/components/Icon.vue'
import { DEFAULT_ALERT_PCT, type Stock } from '@/types'
import { stockDisplayName } from '@/lib/stock-name'

interface DraftHolding {
  code: string
  name: string
  weight: number
  alertPct: number
}

const router = useRouter()
const query = ref('')
const results = ref<Stock[]>([])
const holdings = ref<DraftHolding[]>([])
const keywords = ref<string[]>([])
const notificationsEnabled = ref(false)
const ready = ref(false)
const failed = ref(false)
const error = ref('')
const searchError = ref('')
const saved = ref(false)

const total = computed(() =>
  holdings.value.reduce((sum, item) => sum + (Number(item.weight) || 0), 0),
)

function validAlertPct(value: number) {
  return value >= 1 && value <= 30 && Math.round(value * 2) === value * 2
}

function connected(code: string) {
  return holdings.value.some((item) => item.code === code)
}

async function load() {
  failed.value = false
  try {
    const portfolio = await getPortfolio()
    if (!portfolio) return
    notificationsEnabled.value = portfolio.notificationsEnabled
    keywords.value = [...portfolio.keywords]
    const names = new Map((await getStocks(portfolio.holdings.map((holding) => holding.code))).map((stock) => [stock.code, stock.name]))
    holdings.value = portfolio.holdings.map(holding => ({ ...holding, name: stockDisplayName(holding.code, names.get(holding.code)) }))
  } catch {
    failed.value = true
  } finally {
    ready.value = true
  }
}

let searchRequest = 0
async function search() {
  saved.value = false
  const request = ++searchRequest
  searchError.value = ''
  try { const found = await searchStocks(query.value); if (request === searchRequest) results.value = found }
  catch { if (request === searchRequest) { results.value = []; searchError.value = '종목을 불러오지 못했습니다. 다시 검색해 주세요.' } }
}

function connect(stock: Stock) {
  saved.value = false
  error.value = ''
  if (connected(stock.code)) return
  holdings.value.push({ code: stock.code, name: stock.name, weight: 10, alertPct: DEFAULT_ALERT_PCT })
  query.value = ''
  results.value = []
}

function disconnect(code: string) {
  saved.value = false
  error.value = ''
  holdings.value = holdings.value.filter((item) => item.code !== code)
}

async function save() {
  error.value = ''
  saved.value = false
  if (!holdings.value.length) {
    error.value = '종목을 하나 이상 연결해 주세요.'
    return
  }
  if (holdings.value.some((item) => !item.weight || item.weight <= 0)) {
    error.value = '비중은 0보다 큰 숫자로 입력해 주세요.'
    return
  }
  if (holdings.value.some((item) => !validAlertPct(Number(item.alertPct)))) {
    error.value = '급변 기준은 1~30% 사이, 0.5 단위로 입력해 주세요.'
    return
  }
  if (total.value > 100) {
    error.value = '비중 합이 100%를 넘습니다. 합을 100 이하로 맞춰 주세요.'
    return
  }
  const portfolio = {
    holdings: holdings.value.map((item) => ({ code: item.code, weight: Number(item.weight), alertPct: Number(item.alertPct) })),
    keywords: keywords.value,
    notificationsEnabled: notificationsEnabled.value,
  }
  try { await savePortfolio(portfolio) }
  catch { error.value = '포트폴리오를 저장하지 못했습니다. 다시 시도해 주세요.'; return }
  saved.value = true
  // 알림 종목 구독을 새 포트폴리오에 맞춘다. 실패해도 저장은 끝난 상태다.
  if (portfolio.notificationsEnabled) void resumePush(await getAlertTargets(portfolio))
}

onMounted(load)
</script>

<template>
  <div class="view">
    <header class="bar">
      <button type="button" class="icon-btn" aria-label="뒤로" @click="router.back()">
        <Icon name="back" />
      </button>
      <h1>종목 연결</h1>
    </header>
    <BrewStatus v-if="!ready" kind="roast" />
    <p v-else-if="failed" class="note pad" role="alert">
      정보를 불러오지 못했습니다.
      <button type="button" class="text-btn" @click="load">다시 시도</button>
    </p>
    <form v-else class="stack cascade" @submit.prevent="save">
      <section>
        <p class="note">계좌는 연결하지 않습니다. 이름이나 별칭으로 종목을 찾아 연결합니다.</p>
        <label class="field">
          <span class="sr-only">종목</span>
          <input
            v-model="query"
            type="search"
            placeholder="이름, 별칭, 종목코드"
            autocomplete="off"
            @input="search"
          />
        </label>
        <ul v-if="results.length" class="results">
          <li v-for="stock in results" :key="stock.code">
            <span>
              {{ stock.name }}
              <small>{{ stock.code }}</small>
              <small v-if="stock.alertMonitored === false" class="no-alert" title="실시간 감시 대상이 아니라 급변 알림이 오지 않습니다">알림 미지원</small>
            </span>
            <button type="button" :disabled="connected(stock.code)" @click="connect(stock)">
              {{ connected(stock.code) ? '연결됨' : '연결' }}
            </button>
          </li>
        </ul>
        <p v-if="searchError" class="error" role="alert">{{ searchError }}</p>
        <p v-else-if="query.trim() && !results.length" class="note" role="status">해당하는 종목이 없습니다.</p>
      </section>

      <ConnectionMap
        v-if="holdings.length"
        heading="h2"
        layout="row"
        note="이 기기에 적어 둔 종목입니다."
        :items="holdings.map((item) => ({ key: item.code, label: item.name }))"
      />

      <section>
        <h2>연결된 종목</h2>
        <p v-if="!holdings.length" class="note">연결된 종목이 없습니다.</p>
        <TransitionGroup name="list" tag="ul" class="holdings">
          <li v-for="holding in holdings" :key="holding.code">
            <div class="who">
              <strong>{{ holding.name }}</strong>
              <small>{{ holding.code }}</small>
            </div>
            <label>
              <span class="sr-only">{{ holding.name }} 비중</span>
              <input v-model.number="holding.weight" class="num" type="number" min="1" max="100" inputmode="numeric" @input="saved = false" />
              <span>%</span>
            </label>
            <label class="alert" :title="`${holding.name}이(가) 전일 대비 이만큼 움직이면 알립니다`">
              <span class="tag" aria-hidden="true">알림 ±</span>
              <span class="sr-only">{{ holding.name }} 급변 알림 기준</span>
              <input v-model.number="holding.alertPct" class="num" type="number" min="1" max="30" step="0.5" inputmode="decimal" @input="saved = false" />
              <span>%</span>
            </label>
            <button type="button" @click="disconnect(holding.code)">해제</button>
          </li>
        </TransitionGroup>
        <p class="note">급변 알림은 종목마다 전일 대비 등락률이 기준(기본 ±{{ DEFAULT_ALERT_PCT }}%)을 넘으면 보냅니다.</p>
        <p class="note num">
          비중 합 {{ total }}%
          <template v-if="total < 100"> · 남은 {{ 100 - total }}%</template>
        </p>
      </section>

      <section>
        <h2>관심 키워드</h2>
        <p v-if="!keywords.length" class="note">선택한 키워드가 없습니다.</p>
        <ul v-else class="chips">
          <li v-for="keyword in keywords" :key="keyword">{{ keyword }}</li>
        </ul>
      </section>

      <Transition name="soft">
        <p v-if="error" class="error" role="alert">{{ error }}</p>
      </Transition>
      <Transition name="soft">
        <p v-if="saved" class="note" role="status">연결을 저장했습니다.</p>
      </Transition>
      <button type="submit" class="primary">연결 저장</button>
    </form>
  </div>
</template>

<style scoped>
.pad { padding: 0 16px; }
h2 { margin: 0; font-size: 15px; }
.results, .holdings, .chips { position: relative; margin: 0; padding: 0; list-style: none; }
.results li, .holdings li {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  min-height: 52px;
  border-bottom: 1px solid var(--line);
}
.who { min-width: 0; flex: 1; }
strong, small, .note { display: block; }
small { color: var(--muted); font-size: 12px; }
.holdings label { display: flex; align-items: center; gap: 4px; }
.holdings .alert input { width: 56px; }
.tag { color: var(--muted); font-size: 12px; white-space: nowrap; }
.holdings input {
  width: 64px;
  min-height: 40px;
  padding: 0 8px;
  border: 1px solid var(--line);
  border-radius: 8px;
  background: var(--bg-raised);
}
.results button, .holdings button[type='button'] {
  min-height: 36px;
  padding: 0 12px;
  border: 1px solid var(--line);
  border-radius: 999px;
}
.results button:disabled { opacity: 0.55; }
.chips { display: flex; flex-wrap: wrap; gap: 8px; }
.chips li {
  min-height: 32px;
  padding: 6px 12px;
  border: 1px solid var(--line);
  border-radius: 999px;
}
.primary { width: 100%; }
.error { margin: 0; font-weight: 700; }
.no-alert { margin-left: 6px; padding: 1px 6px; border-radius: 999px; background: var(--line, #e5ddd2); font-size: 11px; }
</style>
