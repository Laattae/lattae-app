<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { getMoveDetail } from '@/api/lattae'
import { recordExplanation } from '@/api/explanation-events'
import BrewMark from '@/components/BrewMark.vue'
import BrewStatus from '@/components/BrewStatus.vue'
import CauseBadge from '@/components/CauseBadge.vue'
import ChangePct from '@/components/ChangePct.vue'
import ConnectionMap from '@/components/ConnectionMap.vue'
import Disclaimer from '@/components/Disclaimer.vue'
import Icon from '@/components/Icon.vue'
import { STAGE_LABEL, UNKNOWN_LINE, formatPrice, formatWhen, stageOf } from '@/lib/format'
import { ROLE_LABEL, causalSources, relevancePct } from '@/lib/sources'
import type { MoveView } from '@/types'

const route = useRoute()
const router = useRouter()
const move = ref<MoveView | null>(null)
const ready = ref(false)
const failed = ref(false)

const vote = ref<'up' | 'down' | null>(null)

const moveId = computed(() => (typeof route.params.id === 'string' ? route.params.id : ''))
const sources = computed(() => causalSources(move.value?.sources ?? []))
// 원인 단계(ADR 0044). 상세는 '왜 이 추론인가'를 보여 주고, 최근접 추론이 최종이 아닌 이유는 마지막 한 줄로만 가볍게 둔다
const stage = computed(() => (move.value ? stageOf(move.value) : 'nearest'))
const isFinalNote = (line: string | undefined) => !!line && line.includes('최종 추론')
const why = computed(() => {
  const lines = move.value?.details ?? []
  return stage.value === 'nearest' && isFinalNote(lines.at(-1)) ? lines.slice(0, -1) : lines
})
const finalNote = computed(() => {
  const last = move.value?.details.at(-1)
  return stage.value === 'nearest' && isFinalNote(last) ? last : null
})

async function load() {
  ready.value = false
  failed.value = false
  try {
    move.value = await getMoveDetail(moveId.value)
    vote.value = null
    // 실제 설명의 화면 노출을 기록한다.
    if (move.value) recordExplanation(move.value, 'impression')
  } catch {
    failed.value = true
  } finally {
    ready.value = true
  }
}

function openEvidence(id: string) {
  if (move.value) recordExplanation(move.value, 'evidence_click', { evidenceId: id })
}

/** 도움 됨/안 됨(같은 버튼을 다시 누르면 취소). 사용자 평가이고 설명이 사실로 맞는지의 정답은 아니다. */
function rate(next: 'up' | 'down') {
  if (!move.value) return
  vote.value = vote.value === next ? null : next
  recordExplanation(move.value, 'feedback', { value: vote.value ?? 'none' })
}

watch(moveId, load, { immediate: true })
</script>

<template>
  <div class="view">
    <header class="bar">
      <button type="button" class="icon-btn" aria-label="뒤로" @click="router.back()">
        <Icon name="back" />
      </button>
      <h1>변동</h1>
    </header>

    <BrewStatus v-if="!ready" kind="espresso" />
    <p v-else-if="failed" class="note pad" role="alert">
      변동을 불러오지 못했습니다.
      <button type="button" class="text-btn" @click="load">다시 시도</button>
    </p>
    <p v-else-if="!move" class="note pad">이 변동을 찾지 못했습니다.</p>
    <article v-else class="stack cascade">
      <BrewMark class="shot" kind="espresso" :size="88" />
      <div class="top">
        <h2>{{ move.name }}</h2>
        <CauseBadge :cause="move.causeType" :scope="move.scope" :stage="stageOf(move)" />
      </div>
      <ChangePct :value="move.changePct" size="lg" />
      <p v-if="move.close !== null" class="price num">{{ formatPrice(move.close) }}</p>
      <p v-else class="note">가격 정보가 없습니다.</p>
      <p class="note">{{ move.asOfLabel }}입니다. 실시간 시세가 아닙니다.</p>
      <p v-if="move.weight !== null" class="note">비중 {{ move.weight }}%</p>

      <section>
        <h3>{{ STAGE_LABEL[stage] }}</h3>
        <p class="lead">{{ move.summary ?? UNKNOWN_LINE }}</p>
        <template v-if="why.length">
          <h4 class="why-title">왜 이렇게 추론했나</h4>
          <ul class="details">
            <li v-for="(line, i) in why" :key="i">{{ line }}</li>
          </ul>
        </template>
        <p v-if="finalNote" class="note final-note">{{ finalNote }}</p>
      </section>

      <section>
        <h3>근거 <small class="note">관련도 순서</small></h3>
        <p v-if="!sources.length" class="note">이 추론에 쓴 공시·뉴스는 없고, 위 가격 흐름으로 추론했습니다.</p>
        <ol v-else class="sources">
          <li v-for="source in sources" :key="source.id" :data-role="source.role">
            <span class="role">
              {{ ROLE_LABEL[source.role] }}
              <span v-if="relevancePct(source) !== null" class="relevance">관련도 {{ relevancePct(source) }}%</span>
            </span>
            <a v-if="source.url" :href="source.url" target="_blank" rel="noopener noreferrer" @click="openEvidence(source.id)">
              {{ source.title }}
              <span class="sr-only">(새 탭)</span>
            </a>
            <span v-else class="title">{{ source.title }}</span>
            <p v-if="source.reason" class="reason">{{ source.reason }}</p>
            <p class="note">{{ [source.publisher, formatWhen(source.publishedAt)].filter(Boolean).join(' · ') }}</p>
          </li>
        </ol>
      </section>

      <section class="rate" aria-label="설명 평가">
        <h3>이 설명이 도움이 됐나요?</h3>
        <div class="rate-buttons">
          <button type="button" :aria-pressed="vote === 'up'" @click="rate('up')">도움 됐어요</button>
          <button type="button" :aria-pressed="vote === 'down'" @click="rate('down')">아쉬워요</button>
        </div>
        <p v-if="vote" class="note" role="status">의견을 남겼습니다. 다시 누르면 취소됩니다.</p>
      </section>

      <ConnectionMap
        v-if="move.related.length"
        :hub="move.name"
        note="방향이 같다는 뜻입니다. 원인이 같다는 뜻은 아닙니다."
        :items="move.related.map((item) => ({ key: item.code, label: item.name, to: item.moveId ? `/moves/${item.moveId}` : null }))"
      />

    </article>
    <Disclaimer />
  </div>
</template>

<style scoped>
.pad { padding: 0 16px; }
.shot { margin-inline: auto; }
h2, h3, p { margin: 0; }
h2 { font-size: 1.4rem; }
.top { display: flex; justify-content: space-between; gap: 8px; align-items: flex-start; }
.price { font-size: 1.05rem; }
h3 small { display: inline; margin-left: 6px; font-size: 12px; font-weight: 500; }
.lead { font-weight: 650; }
.why-title { margin: 12px 0 0; font-size: 0.9rem; font-weight: 600; }
.final-note { margin-top: 10px; font-size: 0.8rem; }
.details { margin: 8px 0 0; padding-left: 18px; display: flex; flex-direction: column; gap: 6px; line-height: 1.55; }
.sources { margin: 0; padding: 0; list-style: none; display: flex; flex-direction: column; gap: 14px; }
.sources li { display: flex; flex-direction: column; gap: 3px; padding-left: 10px; border-left: 3px solid var(--line); }
.sources li[data-role='primary'] { border-left-color: var(--accent); }
.sources a { text-decoration: underline; text-underline-offset: 2px; }
.role { font-size: 12px; font-weight: 700; color: var(--muted); }
.reason { font-size: 14px; }
.relevance { margin-left: 6px; font-variant-numeric: tabular-nums; color: var(--accent); }
.sample { margin: 0 0 6px; }
.rate-buttons { display: flex; gap: 8px; }
.rate-buttons button { padding: 8px 14px; border-radius: 999px; border: 1px solid var(--line); background: transparent; font: inherit; cursor: pointer; }
.rate-buttons button[aria-pressed='true'] { background: var(--accent); border-color: var(--accent); color: #4a2c1d; font-weight: 700; }
</style>
