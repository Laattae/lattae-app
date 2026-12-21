<script setup lang="ts">
import { computed } from 'vue'
import { phaseOf, PULL_TRIGGER } from '@/lib/pull-refresh'

const props = defineProps<{ distance: number; refreshing: boolean }>()
const phase = computed(() => phaseOf(props.distance, props.refreshing))
const label = computed(() => ({ idle: '', pulling: '당겨서 새로고침', armed: '놓으면 새로고침', refreshing: '새로고침 중' })[phase.value])
const turn = computed(() => Math.min(1, props.distance / PULL_TRIGGER) * 180)
</script>

<template>
  <div class="pull" :class="phase" :style="{ height: `${distance}px` }" aria-hidden="true">
    <span class="spin" :style="phase === 'refreshing' ? undefined : { transform: `rotate(${turn}deg)` }">↓</span>
    <span class="txt">{{ label }}</span>
  </div>
  <p class="sr-only" role="status">{{ phase === 'refreshing' ? '새로고침 중' : '' }}</p>
</template>

<style scoped>
.pull {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  overflow: hidden;
  color: var(--muted);
  font-size: 12px;
  font-weight: 650;
}

.pull.idle { height: 0; transition: height 0.24s var(--ease-out); }
.pull.refreshing { transition: height 0.24s var(--ease-out); }

.spin {
  display: inline-block;
  font-size: 14px;
  transition: transform 0.12s linear;
}

.refreshing .spin { animation: spin 0.8s linear infinite; }

@keyframes spin { to { transform: rotate(360deg); } }

@media (prefers-reduced-motion: reduce) {
  .refreshing .spin { animation: none; }
}
</style>
