<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { feedPosterUrl, feedVideoUrl } from '@/api/feed'
import type { FeedAction, FeedVideo } from '@/feed/types'
import Icon from './Icon.vue'

const props = defineProps<{ video: FeedVideo; active: boolean; loadMedia: boolean; liked: boolean; saved: boolean; reason: string }>()
const emit = defineEmits<{ action: [action: FeedAction] }>()
const player = ref<HTMLVideoElement | null>(null)
const failed = ref(false)
const retry = ref(0)
let watched = 0, reported = -1, lastTime = 0, lastWall = 0
let entered = false, didPlay = false, playbackId = crypto.randomUUID()

function resetSample() {
  lastTime = player.value?.currentTime ?? 0
  lastWall = performance.now()
}

function sample() {
  const video = player.value
  if (!video || !props.active || document.hidden || video.paused || video.seeking) { resetSample(); return }
  const delta = video.currentTime - lastTime
  const elapsed = (performance.now() - lastWall) / 1000
  if (delta > 0) watched = Math.min(props.video.durationSeconds, watched + Math.min(delta, elapsed * video.playbackRate + 0.1))
  resetSample()
  if (watched - Math.max(0, reported) >= 5) flush()
}

function flush() {
  if (!didPlay || watched === reported) return
  emit('action', { type: 'view', watchedSeconds: watched, playbackId })
  reported = watched
}

function pause() {
  // timeupdate normally samples before pause; include only the remaining playing
  // interval, never a seek, an inactive/hidden interval or buffering.
  const video = player.value
  if (video && props.active && !document.hidden && !video.seeking && lastWall) {
    const delta = video.currentTime - lastTime
    if (delta > 0) watched = Math.min(props.video.durationSeconds, watched + Math.min(delta, (performance.now() - lastWall) / 1000 * video.playbackRate + 0.1))
  }
  resetSample()
  flush()
}

async function syncPlayback() {
  // Run before v-if removes a distant player's element after a scroll jump.
  if (!props.active) {
    player.value?.pause(); flush(); entered = false
  }
  await nextTick()
  const video = player.value
  if (!video) return
  if (props.active && !document.hidden) {
    if (!entered) {
      entered = true; didPlay = false; watched = 0; reported = -1; playbackId = crypto.randomUUID()
      emit('action', { type: 'impression' })
    }
    resetSample()
    // Muted inline autoplay may still be blocked; native controls remain usable.
    await video.play().catch(() => {})
  } else { video.pause(); flush() }
}

function visibility() { void syncPlayback() }
function playing() { didPlay = true; resetSample() }
watch(() => [props.active, props.loadMedia, retry.value], () => { void syncPlayback() }, { immediate: true })
onMounted(() => { document.addEventListener('visibilitychange', visibility); window.addEventListener('pagehide', pause) })
onBeforeUnmount(() => { pause(); player.value?.pause(); document.removeEventListener('visibilitychange', visibility); window.removeEventListener('pagehide', pause) })
</script>

<template>
  <div class="video-card">
    <video
      v-if="loadMedia && !failed"
      :key="retry"
      ref="player"
      :src="feedVideoUrl(video)"
      :poster="feedPosterUrl(video)"
      :aria-label="video.title"
      :preload="active ? 'auto' : 'metadata'"
      controls
      playsinline
      muted
      @playing="playing"
      @timeupdate="sample"
      @seeking="resetSample"
      @seeked="resetSample"
      @waiting="resetSample"
      @pause="pause"
      @ended="flush"
      @error="failed = true"
    ></video>
    <div v-else-if="failed" class="media-error" role="alert">
      <p>영상을 불러오지 못했습니다.</p>
      <button type="button" @click="failed = false; retry += 1">다시 재생</button>
    </div>
    <footer>
      <p class="reason">{{ reason }}</p>
      <h2>{{ video.title }}</h2>
      <div class="meta">
        <span>{{ video.source === 'HANKYUNG' ? '한국경제' : video.source }}</span>
        <time v-if="video.publishedAt" :datetime="video.publishedAt">{{ video.publishedAt.slice(0, 10) }}</time>
        <a v-if="video.sourceUrl" :href="video.sourceUrl" target="_blank" rel="noopener noreferrer" @click="emit('action', { type: 'click' })">기사 원문<span class="sr-only"> (새 탭)</span></a>
      </div>
      <div class="tags" aria-label="뉴스 주제">
        <span v-for="tag in video.newsTags" :key="tag.key">{{ tag.label }}</span>
      </div>
    </footer>
    <div class="actions">
      <button type="button" :aria-label="liked ? '좋아요 취소' : '좋아요'" :aria-pressed="liked" @click="emit('action', { type: 'like', on: !liked })">
        <Icon name="heart" :filled="liked" />
      </button>
      <button type="button" :aria-label="saved ? '저장 취소' : '저장'" :aria-pressed="saved" @click="emit('action', { type: 'save', on: !saved })">
        <Icon name="bookmark" :filled="saved" />
      </button>
    </div>
  </div>
</template>

<style scoped>
.video-card { position: relative; height: 100%; color: #f7ebda; background: #211a16; }
video { display: block; width: 100%; height: calc(100% - 190px - env(safe-area-inset-bottom)); min-height: 120px; object-fit: contain; background: #17120f; }
footer { padding: 10px 64px 88px 16px; }
h2 { display: -webkit-box; overflow: hidden; -webkit-line-clamp: 2; -webkit-box-orient: vertical; margin: 4px 0 6px; font-size: 16px; line-height: 1.4; }
p { margin: 0; }
.reason { color: #e9c8a3; font-size: 11px; }
.meta, .tags { display: flex; flex-wrap: wrap; gap: 5px 10px; font-size: 11px; color: #d9c7b7; }
.meta a { text-decoration: underline; text-underline-offset: 3px; }
.tags { margin-top: 6px; }
.tags span { padding: 2px 6px; border: 1px solid #665044; border-radius: 8px; }
.actions { position: absolute; right: 8px; bottom: calc(100px + env(safe-area-inset-bottom)); display: flex; flex-direction: column; gap: 8px; }
.actions button { display: grid; place-items: center; width: 44px; height: 44px; border: 0; border-radius: 50%; color: inherit; background: #382c25; }
.actions button[aria-pressed='true'] { color: #f3be91; }
.media-error { display: flex; height: calc(100% - 190px); flex-direction: column; align-items: center; justify-content: center; gap: 12px; }
.media-error button { padding: 8px 14px; border: 1px solid #d9c7b7; border-radius: 8px; color: inherit; background: transparent; }
</style>
