<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { getAccount, getPortfolio, getSession, type AuthProvider } from '@/api/lattae'
import BrewStatus from '@/components/BrewStatus.vue'
import { applyUpdate, buildLabel, currentBuild, fetchLatestBuild, type AppBuild } from '@/lib/app-version'
import { canInstall, isStandalone, openGuide, promptInstall } from '@/lib/install'

const ready = ref(false)
const failed = ref(false)
const provider = ref<AuthProvider | null>(null)
const account = ref<Awaited<ReturnType<typeof getAccount>>>(null)
const holdingCount = ref(0)
const keywordCount = ref(0)

const providerLabel: Record<AuthProvider, string> = {
  google: '구글',
}

const accountName = computed(() =>
  account.value?.name ?? (provider.value ? `${providerLabel[provider.value]} 계정` : '로그인된 계정'),
)

const holdingAside = computed(() => {
  const stocks = `${holdingCount.value}종목`
  const keywords = keywordCount.value ? ` · 키워드 ${keywordCount.value}개` : ''
  return `${stocks}${keywords}`
})

async function load() {
  failed.value = false
  try {
    provider.value = await getSession()
    account.value = await getAccount()
    const portfolio = await getPortfolio()
    holdingCount.value = portfolio?.holdings.length ?? 0
    keywordCount.value = portfolio?.keywords.length ?? 0
  } catch {
    failed.value = true
  } finally {
    ready.value = true
  }
}

// 휴대폰 앱 설치: 안드로이드 크롬 등은 버튼 하나로 설치 창을 띄우고, iPhone은 방법을 안내한다. 앱으로 열었으면 숨긴다
const installed = isStandalone()
const installNote = ref('')
async function install() {
  installNote.value = (await promptInstall()) ? '설치했습니다. 홈 화면의 라떼에서 알림을 켜 주세요.' : ''
}

// 앱 버전: 서버의 /version.json과 지금 실행 중인 번들을 비교한다
const latest = ref<AppBuild | null>(null)
const versionState = ref<'checking' | 'latest' | 'outdated' | 'unknown' | 'updating'>('checking')
const versionText = computed(() => ({
  checking: '확인 중',
  latest: '최신 버전입니다',
  outdated: latest.value ? `새 버전 ${buildLabel(latest.value)}` : '새 버전이 있습니다',
  unknown: '확인하지 못했습니다',
  updating: '업데이트하는 중',
})[versionState.value])

async function checkVersion() {
  versionState.value = 'checking'
  try {
    latest.value = await fetchLatestBuild()
    versionState.value = !latest.value ? 'unknown' : latest.value.id === currentBuild.id ? 'latest' : 'outdated'
  } catch {
    versionState.value = 'unknown'
  }
}

async function update() {
  versionState.value = 'updating'
  await applyUpdate({ serviceWorker: navigator.serviceWorker, caches: globalThis.caches, reload: () => location.reload() })
}

onMounted(() => { void load(); void checkVersion() })
</script>

<template>
  <div class="view">
    <header class="bar">
      <h1>내 정보</h1>
    </header>
    <BrewStatus v-if="!ready" kind="latte" />
    <p v-else-if="failed" class="note pad" role="alert">
      정보를 불러오지 못했습니다.
      <button type="button" class="text-btn" @click="load">다시 시도</button>
    </p>
    <div v-else class="board">
      <section class="card who" aria-label="계정">
        <span class="badge" :data-provider="provider ?? 'none'" aria-hidden="true">
          <span>{{ provider === 'google' ? 'G' : '?' }}</span>
        </span>
        <div>
          <h2>{{ accountName }}</h2>
          <p class="note">{{ account?.email ?? '이 기기에 로그인되어 있습니다.' }}</p>
        </div>
      </section>

      <section class="card" aria-labelledby="setup-title">
        <h2 id="setup-title" class="label">설정</h2>
        <RouterLink class="row" to="/me/holdings">
          <span>종목 연결</span>
          <span class="aside">{{ holdingAside }}</span>
          <span class="chevron" aria-hidden="true" />
        </RouterLink>
      </section>

      <section class="card" aria-labelledby="account-title">
        <h2 id="account-title" class="label">계정</h2>
        <RouterLink class="row" to="/me/account">
          <span>계정 설정</span>
          <span class="aside">{{ provider ? providerLabel[provider] : '' }}</span>
          <span class="chevron" aria-hidden="true" />
        </RouterLink>
      </section>

      <section v-if="!installed" class="card" aria-labelledby="install-title">
        <h2 id="install-title" class="label">휴대폰 앱</h2>
        <button v-if="canInstall" type="button" class="row row-btn" @click="install">
          <span>휴대폰에 앱 설치</span>
          <span class="aside">홈 화면에 추가</span>
          <span class="chevron" aria-hidden="true" />
        </button>
        <button v-else type="button" class="row row-btn" @click="openGuide">
          <span>앱으로 설치하는 방법</span>
          <span class="aside">알림을 받으려면</span>
          <span class="chevron" aria-hidden="true" />
        </button>
        <p v-if="installNote" class="note install-note" role="status">{{ installNote }}</p>
      </section>

      <section class="card" aria-labelledby="version-title">
        <h2 id="version-title" class="label">앱 버전</h2>
        <div class="row version">
          <span>
            <span class="version-now">{{ buildLabel(currentBuild) }}</span>
            <span class="version-state" role="status">{{ versionText }}</span>
          </span>
          <button v-if="versionState === 'unknown'" type="button" class="update-btn" @click="checkVersion">다시 확인</button>
          <button v-else type="button" class="update-btn" :disabled="versionState !== 'outdated'" @click="update">
            {{ versionState === 'updating' ? '업데이트 중' : versionState === 'outdated' ? '업데이트' : '최신' }}
          </button>
        </div>
      </section>

      <section class="card" aria-labelledby="info-title">
        <h2 id="info-title" class="label">안내</h2>
        <RouterLink class="row" to="/me/privacy">
          <span>개인정보 처리방침</span>
          <span class="chevron" aria-hidden="true" />
        </RouterLink>
        <RouterLink class="row" to="/me/terms">
          <span>이용약관</span>
          <span class="chevron" aria-hidden="true" />
        </RouterLink>
      </section>
    </div>
  </div>
</template>

<style scoped>
.pad { padding: 0 16px; }

.board {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 4px 12px 16px;
}

.card {
  padding: 6px 0;
  border-radius: 18px;
  background: var(--bg-raised);
  box-shadow: 0 8px 24px rgb(74 44 29 / 8%);
}

.who {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 16px;
}

.who h2,
.label {
  margin: 0;
}

.who h2 {
  font-size: 17px;
  letter-spacing: -0.03em;
}

.badge {
  display: grid;
  width: 48px;
  height: 48px;
  flex: none;
  place-items: center;
  border-radius: 50%;
  background: #fee500;
  color: #191919;
  font-size: 20px;
  font-weight: 750;
}

.badge[data-provider='google'] {
  border: 1px solid #e4e4e4;
  background: #fff;
  color: #4285f4;
}

.badge[data-provider='apple'] {
  background: #111;
  color: #fff;
}

.badge svg {
  width: 24px;
  height: 24px;
}

.label {
  padding: 10px 16px 2px;
  color: var(--muted);
  font-size: 12px;
  font-weight: 650;
}

.row {
  display: flex;
  align-items: center;
  gap: 10px;
  min-height: 52px;
  padding: 0 16px;
  text-decoration: none;
}

.row-btn {
  width: 100%;
  border: 0;
  background: transparent;
  color: inherit;
  font: inherit;
  text-align: left;
}

.install-note {
  padding: 0 16px 12px;
}

.row + .row {
  border-top: 1px solid var(--line);
}

.row span:first-child {
  flex: 1;
  font-weight: 650;
}

.aside {
  color: var(--muted);
  font-size: 13px;
  font-variant-numeric: tabular-nums;
}

.version > span:first-child {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 8px 0;
}

.version-now {
  font-variant-numeric: tabular-nums;
}

.version-state {
  color: var(--muted);
  font-size: 12px;
  font-weight: 500;
}

.update-btn {
  flex: none;
  min-height: 34px;
  padding: 0 14px;
  border: 0;
  border-radius: 999px;
  background: var(--text);
  color: var(--bg-raised);
  font-weight: 650;
}

.update-btn:disabled {
  background: var(--line);
  color: var(--muted);
}

.chevron {
  width: 8px;
  height: 8px;
  border-top: 1.7px solid var(--muted);
  border-right: 1.7px solid var(--muted);
  transform: rotate(45deg);
}
</style>
