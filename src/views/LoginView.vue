<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { getLastProvider, getPortfolio, signIn, type AuthProvider } from '@/api/lattae'
import { SignInCancelled, googleAuthEnabled } from '@/lib/auth'

const router = useRouter()
const recent = ref<AuthProvider | null>(null)

const providers = [
  { id: 'google', label: '구글로 로그인' },
] as const

onMounted(async () => {
  recent.value = await getLastProvider()
})

const busy = ref(false)
const error = ref('')

async function enter(provider: AuthProvider) {
  if (busy.value) return
  busy.value = true
  error.value = ''
  try {
    await signIn(provider)
    const portfolio = await getPortfolio()
    await router.replace(portfolio ? '/home' : '/onboarding')
  } catch (e) {
    if (!(e instanceof SignInCancelled)) {
      console.error(e)
      error.value = '로그인하지 못했습니다. 잠시 후 다시 시도해 주세요.'
    }
    return
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <div class="view login">
    <div class="hero">
      <p class="lead">Your portfolio, explained.</p>
      <h1>
        <img src="/lattae-icon-512.png" alt="Lattae" width="128" height="128" />
      </h1>
      <div class="providers">
        <div v-for="provider in providers" :key="provider.id" class="provider">
          <p v-if="recent === provider.id" class="bubble">최근 로그인</p>
          <button
            type="button"
            :class="provider.id"
            :disabled="busy || !googleAuthEnabled"
            :aria-label="recent === provider.id ? `${provider.label}, 최근 로그인` : provider.label"
            @click="enter(provider.id)"
          >
          <span aria-hidden="true">G</span>
          </button>
        </div>
      </div>
      <p v-if="error" class="error" role="alert">{{ error }}</p>
      <p v-if="!googleAuthEnabled" class="error" role="status">로그인 서비스를 준비 중입니다.</p>
    </div>
  </div>
</template>

<style scoped>
.login {
  display: flex;
  flex-direction: column;
  height: 100%;
  padding: 22vh 28px calc(28px + env(safe-area-inset-bottom));
  background: #fff;
  text-align: center;
}

.hero {
  flex: 1;
}

.error {
  margin: 16px 0 0;
  color: var(--up);
  font-size: 14px;
}

.lead {
  margin: 0;
  font-size: 20px;
  font-weight: 650;
  letter-spacing: -0.03em;
  line-height: 1.35;
}

h1 {
  display: flex;
  justify-content: center;
  margin: 28px 0 0;
}

h1 img {
  width: 128px;
  height: 128px;
}

.providers {
  display: flex;
  justify-content: center;
  gap: 18px;
  margin-top: 52px;
}

.provider {
  position: relative;
}

.bubble {
  position: absolute;
  bottom: calc(100% + 10px);
  left: 50%;
  margin: 0;
  padding: 6px 10px;
  border-radius: 999px;
  background: #4a2c1d;
  color: #fff;
  font-size: 12px;
  font-weight: 650;
  letter-spacing: -0.03em;
  line-height: 1.2;
  white-space: nowrap;
  transform: translateX(-50%);
}

.bubble::after {
  content: '';
  position: absolute;
  top: 100%;
  left: 50%;
  border: 5px solid transparent;
  border-top-color: #4a2c1d;
  transform: translateX(-50%);
}

.providers button {
  display: grid;
  width: 64px;
  height: 64px;
  place-items: center;
  border-radius: 50%;
  font-size: 28px;
  font-weight: 750;
}

.providers svg {
  width: 30px;
  height: 30px;
}

.kakao {
  background: #fee500;
  color: #191919;
}

.google {
  border: 1px solid #e4e4e4;
  background: #fff;
  color: #4285f4;
}

.apple {
  background: #111;
  color: #fff;
}

</style>
