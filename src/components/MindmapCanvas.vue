<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, useId, watch } from 'vue'
import type { MindmapEdge, MindmapNode } from '@/mindmap/types'
import { createMindmapRenderer, isRoot } from '@/mindmap/renderer'

const props = defineProps<{ nodes: MindmapNode[]; edges: MindmapEdge[]; selectedId: string | null }>()
const emit = defineEmits<{ select: [id: string]; clear: []; error: [message: string] }>()
const host = ref<HTMLElement | null>(null)
const loading = ref(false), error = ref(''), activeIndex = ref(0)
const helpId = useId()
const keyboardNodes = computed(() => [...props.nodes].sort((a, b) => Number(isRoot(b)) - Number(isRoot(a)) || a.label.localeCompare(b.label, 'ko')))
const activeNode = computed(() => keyboardNodes.value[activeIndex.value % Math.max(1, keyboardNodes.value.length)])
let renderer: ReturnType<typeof createMindmapRenderer> | undefined
let observer: ResizeObserver | undefined, frame = 0, mounted = false

function resize() {
  cancelAnimationFrame(frame)
  frame = requestAnimationFrame(() => {
    if (!mounted || !host.value) return
    const rect = host.value.getBoundingClientRect()
    void renderer?.resize(rect.width, rect.height)
  })
}
function sync() {
  if (!renderer) return
  loading.value = props.nodes.length > 0
  void renderer.update(props.nodes, props.edges)
}
function keyboard(event: KeyboardEvent) {
  if (['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp'].includes(event.key)) {
    event.preventDefault()
    const direction = event.key === 'ArrowLeft' || event.key === 'ArrowUp' ? -1 : 1
    activeIndex.value = (activeIndex.value + direction + keyboardNodes.value.length) % Math.max(1, keyboardNodes.value.length)
  } else if (event.key === 'Enter' && activeNode.value) {
    event.preventDefault(); emit('select', activeNode.value.id)
  } else if (event.key === 'Escape') emit('clear')
  else if (event.key === '+' || event.key === '=') { event.preventDefault(); void renderer?.zoomIn() }
  else if (event.key === '-') { event.preventDefault(); void renderer?.zoomOut() }
  else if (event.key === 'Home') { event.preventDefault(); void renderer?.fit() }
}
watch([() => props.nodes, () => props.edges], sync)
watch(() => props.selectedId, id => {
  const index = keyboardNodes.value.findIndex(node => node.id === id)
  if (index >= 0) activeIndex.value = index
  void renderer?.select(id)
})
onMounted(() => {
  mounted = true
  if (!host.value) return
  const rect = host.value.getBoundingClientRect()
  renderer = createMindmapRenderer(host.value, {
    width: rect.width || 320, height: rect.height || 540,
    reducedMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    onSelect: id => emit('select', id), onClear: () => emit('clear'),
    onReady: () => { if (mounted) { loading.value = false; error.value = '' } },
    onError: failure => {
      if (!mounted) return
      loading.value = false
      error.value = '연결 지도를 표시하지 못했습니다. 잠시 후 다시 시도해 주세요.'
      emit('error', failure.message)
    },
  })
  if (typeof ResizeObserver !== 'undefined') { observer = new ResizeObserver(resize); observer.observe(host.value) }
  else window.addEventListener('resize', resize)
  sync()
  void renderer.select(props.selectedId)
})
onBeforeUnmount(() => {
  mounted = false; observer?.disconnect(); cancelAnimationFrame(frame)
  window.removeEventListener('resize', resize)
  void renderer?.destroy()
})
defineExpose({ fit: () => renderer?.fit(), zoomIn: () => renderer?.zoomIn(), zoomOut: () => renderer?.zoomOut() })
</script>

<template>
  <div class="mindmap-canvas" role="group" aria-label="보유 종목을 중심으로 연결한 뉴스 지도" :aria-describedby="helpId"
    :aria-busy="loading" tabindex="0" @keydown="keyboard">
    <div ref="host" class="mindmap-canvas__surface" aria-hidden="true" />
    <p :id="helpId" class="mindmap-canvas__sr">드래그로 이동하고 두 손가락으로 확대합니다. 키보드는 화살표로 종목과 주제를 이동하고 Enter로 선택합니다. Escape로 선택을 해제합니다.</p>
    <p class="mindmap-canvas__sr" aria-live="polite">{{ activeNode?.label }}</p>
    <p v-if="error" class="mindmap-canvas__status mindmap-canvas__status--error" role="alert">{{ error }}</p>
    <p v-else-if="loading" class="mindmap-canvas__status" role="status">종목의 연결을 배치하고 있어요</p>
    <span v-if="nodes.length && !error && !loading" class="mindmap-canvas__gesture" aria-hidden="true">끌어서 이동 · 두 손가락으로 확대</span>
  </div>
</template>

<style scoped>
.mindmap-canvas { position: relative; width: 100%; min-width: 0; height: 100%; min-height: 0; overflow: hidden; background: #211b19; border-radius: inherit; touch-action: none; }
.mindmap-canvas:focus-visible { outline: 2px solid #d8b477; outline-offset: -3px; }
.mindmap-canvas__surface { position: absolute; inset: 0; touch-action: none; }
.mindmap-canvas__status { position: absolute; top: 16px; left: 16px; right: 16px; margin: 0; padding: 10px 14px; border: 1px solid #655142; border-radius: 8px; background: #2d2420; color: #e7d7c7; font-size: 13px; line-height: 1.6; pointer-events: none; }
.mindmap-canvas__status--error { color: #f1c3b5; border-color: #97654f; }
.mindmap-canvas__gesture { position: absolute; bottom: 16px; left: 50%; transform: translateX(-50%); color: #baaa9d; font-size: 11px; white-space: nowrap; pointer-events: none; }
.mindmap-canvas__sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
</style>
