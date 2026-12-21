<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import { canInstall, dismissGuide, guideOpen, platformOf, promptInstall } from '@/lib/install'

const platform = platformOf(navigator.userAgent)
const dialog = ref<HTMLElement | null>(null)
const installing = ref(false)
const note = ref('')

// 플랫폼마다 "홈 화면에 앱을 놓는" 단계만 다르다. 마지막 단계(알림 켜기)는 같다
const steps = computed(() => {
  const home = platform === 'ios'
    ? ['사파리 아래쪽 공유 버튼을 누릅니다', '홈 화면에 추가를 누릅니다']
    : canInstall.value
      ? ['아래 앱 설치 버튼을 누릅니다']
      : ['브라우저 메뉴(⋮)를 엽니다', '앱 설치 또는 홈 화면에 추가를 누릅니다']
  return [...home, '홈 화면의 라떼를 열고 마이페이지 → 계정 설정에서 알림을 켭니다']
})

async function install() {
  installing.value = true
  try {
    const ok = await promptInstall()
    note.value = ok ? '설치했습니다. 홈 화면의 라떼에서 알림을 켜 주세요.' : '설치를 취소했습니다.'
  } finally {
    installing.value = false
  }
}

function close() {
  guideOpen.value = false
}

function onKey(e: KeyboardEvent) {
  if (e.key === 'Escape') close()
}

watch(guideOpen, async (open) => {
  note.value = ''
  if (open) {
    document.addEventListener('keydown', onKey)
    await nextTick()
    dialog.value?.focus()
  } else {
    document.removeEventListener('keydown', onKey)
  }
})
onBeforeUnmount(() => document.removeEventListener('keydown', onKey))
</script>

<template>
  <Transition name="sheet">
    <div v-if="guideOpen" class="scrim" @click.self="close">
      <section
        ref="dialog"
        class="sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby="install-title"
        tabindex="-1"
      >
        <span class="grab" aria-hidden="true"></span>
        <h2 id="install-title">휴대폰 앱으로 받기</h2>
        <p class="lead">홈 화면에 추가하면 급변 알림을 받을 수 있어요.</p>
        <ol class="steps">
          <li v-for="(step, i) in steps" :key="step">
            <span class="n" aria-hidden="true">{{ i + 1 }}</span>
            <span>{{ step }}</span>
          </li>
        </ol>
        <button v-if="canInstall" type="button" class="primary" :disabled="installing" @click="install">
          {{ installing ? '설치 창을 여는 중' : '앱 설치' }}
        </button>
        <p v-if="note" class="note" role="status">{{ note }}</p>
        <div class="actions">
          <button type="button" class="text-btn muted" @click="dismissGuide()">더 이상 안 보기</button>
          <button type="button" class="text-btn" @click="close">닫기</button>
        </div>
      </section>
    </div>
  </Transition>
</template>

<style scoped>
.scrim {
  position: absolute;
  z-index: 30;
  inset: 0;
  display: flex;
  align-items: flex-end;
  background: rgb(42 24 16 / 42%);
}

.sheet {
  width: 100%;
  padding: 10px 20px calc(16px + env(safe-area-inset-bottom));
  border-radius: 22px 22px 0 0;
  background: var(--bg-raised);
  box-shadow: 0 -12px 32px rgb(42 24 16 / 22%);
  outline: none;
}

.grab {
  display: block;
  width: 40px;
  height: 4px;
  margin: 0 auto 14px;
  border-radius: 999px;
  background: var(--line);
}

h2 {
  margin: 0;
  font-size: 20px;
  letter-spacing: -0.03em;
}

.lead {
  margin: 6px 0 16px;
  color: var(--muted);
  font-size: 14px;
}

.steps {
  display: grid;
  gap: 12px;
  margin: 0 0 18px;
  padding: 0;
  list-style: none;
}

.steps li {
  display: grid;
  grid-template-columns: 28px 1fr;
  align-items: center;
  gap: 10px;
  font-size: 15px;
  line-height: 1.4;
}

.n {
  display: grid;
  width: 28px;
  height: 28px;
  place-items: center;
  border-radius: 50%;
  background: var(--accent);
  color: #4a2c1d;
  font-size: 13px;
  font-weight: 750;
}

.primary {
  width: 100%;
  margin-bottom: 6px;
}

.note {
  margin: 4px 0 0;
}

.actions {
  display: flex;
  justify-content: space-between;
  margin-top: 6px;
}

.muted {
  color: var(--muted);
}

.sheet-enter-active,
.sheet-leave-active {
  transition: background-color 0.24s var(--ease-out);
}

.sheet-enter-active .sheet,
.sheet-leave-active .sheet {
  transition: transform 0.32s var(--ease-out);
}

.sheet-enter-from,
.sheet-leave-to {
  background-color: transparent;
}

.sheet-enter-from .sheet,
.sheet-leave-to .sheet {
  transform: translateY(100%);
}

@media (prefers-reduced-motion: reduce) {
  .sheet-enter-active .sheet,
  .sheet-leave-active .sheet {
    transition: none;
  }
}
</style>
