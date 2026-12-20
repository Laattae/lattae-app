<script setup lang="ts">
import { nextTick, onBeforeUnmount, ref, watch } from 'vue'
import { feedPosterUrl, feedVideoUrl } from '@/api/feed'
import type { FeedVideo } from '@/feed/types'
import { youtubeEnabled } from '@/feed/youtube-consent'
import { requiresYoutubeConsent } from '@/feed/media'
import FeedSourceBadge from './FeedSourceBadge.vue'

const props = defineProps<{ video: FeedVideo; active: boolean }>()
const player = ref<HTMLVideoElement | null>(null)
const ready = ref(false), failed = ref(false)
const posterFailed = ref(false)

function stop() {
  const video = player.value
  if (!video) return
  video.pause()
  video.removeAttribute('src')
  video.load()
}

watch(() => props.active, async (active) => {
  ready.value = false
  if (!active) { stop(); return }
  failed.value = false
  await nextTick()
  if (!props.active || document.hidden) return
  await player.value?.play().catch(() => { ready.value = false })
}, { immediate: true })
onBeforeUnmount(stop)
</script>

<template>
  <div class="thumbnail" aria-hidden="true">
    <img v-if="feedPosterUrl(video) && (!requiresYoutubeConsent(feedPosterUrl(video)) || youtubeEnabled) && !posterFailed" :src="feedPosterUrl(video)" alt="" loading="lazy" decoding="async" width="320" height="568" @error="posterFailed = true"/>
    <span v-else class="thumbnail-placeholder"><FeedSourceBadge :provider="video.provider"/><span>{{ video.provider === 'youtube' ? 'YouTube' : '썸네일 없음' }}</span></span>
    <video v-if="video.provider !== 'youtube' && active && !failed" ref="player" :src="feedVideoUrl(video)" :poster="feedPosterUrl(video)"
      :class="{ ready }" muted loop playsinline preload="auto" tabindex="-1" disablepictureinpicture
      @playing="ready = true" @error="failed = true" />
    <span v-if="active && ready" class="preview-label">미리보기</span>
  </div>
</template>

<style scoped>
.thumbnail, img, video { position: absolute; inset: 0; width: 100%; height: 100%; }
.thumbnail { overflow: hidden; background: #382c25; }
img, video { display: block; object-fit: cover; }
video { opacity: 0; pointer-events: none; }
video.ready { opacity: 1; }
.preview-label { position: absolute; top: 7px; left: 6px; padding: 3px 5px; border-radius: 4px; color: #fff; background: rgb(23 18 15 / 72%); font-size: 10px; font-weight: 650; }
.thumbnail-placeholder { display: flex; height: 100%; flex-direction: column; align-items: center; justify-content: center; gap: 8px; color: #fff; font-size: 12px; }
</style>
