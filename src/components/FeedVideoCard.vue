<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, useId, watch } from 'vue'
import { feedPosterUrl, feedVideoUrl } from '@/api/feed'
import { sourceProfile } from '@/feed/source'
import type { FeedAction, FeedVideo } from '@/feed/types'
import Icon from './Icon.vue'

const props = defineProps<{ video: FeedVideo; active: boolean; loadMedia: boolean; liked: boolean; saved: boolean; reason: string }>()
const emit = defineEmits<{ action: [action: FeedAction] }>()
const player = ref<HTMLVideoElement | null>(null)
const failed = ref(false)
const retry = ref(0)
// 접힌 오버레이(출처 프로필 + 제목 말줄임)와 펼친 상세 정보 사이를 전환한다.
const open = ref(false)
const paused = ref(true)
const muted = ref(true)
const detailId = `feed-detail-${useId()}`
const profile = computed(() => sourceProfile(props.video.source))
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
    video.muted = muted.value
    // Muted inline autoplay may still be blocked; tapping the video starts playback.
    await video.play().catch(() => {})
  } else { video.pause(); flush() }
}

function togglePlay() {
  const video = player.value
  if (!video) return
  if (video.paused) void video.play().catch(() => {})
  else video.pause()
}

function toggleMute() {
  muted.value = !muted.value
  if (player.value) player.value.muted = muted.value
}

function visibility() { void syncPlayback() }
function playing() { didPlay = true; resetSample() }
watch(() => [props.active, props.loadMedia, retry.value], () => { void syncPlayback() }, { immediate: true })
watch(() => props.active, (active) => { if (!active) open.value = false })
onMounted(() => { document.addEventListener('visibilitychange', visibility); window.addEventListener('pagehide', pause) })
onBeforeUnmount(() => { pause(); player.value?.pause(); document.removeEventListener('visibilitychange', visibility); window.removeEventListener('pagehide', pause) })
</script>

<template>
  <div class="video-card" :class="{ open }">
    <video
      v-if="loadMedia && !failed"
      :key="retry"
      ref="player"
      :src="feedVideoUrl(video)"
      :poster="feedPosterUrl(video)"
      :aria-label="video.title"
      :preload="active ? 'auto' : 'metadata'"
      muted
      playsinline
      @play="paused = false"
      @playing="playing"
      @timeupdate="sample"
      @seeking="resetSample"
      @seeked="resetSample"
      @waiting="resetSample"
      @pause="paused = true; pause()"
      @ended="paused = true; flush()"
      @error="failed = true"
    ></video>
    <div v-else-if="failed" class="media-error" role="alert">
      <p>영상을 불러오지 못했습니다.</p>
      <button type="button" @click="failed = false; retry += 1">다시 재생</button>
    </div>
    <button v-if="loadMedia && !failed" type="button" class="tap" :aria-label="paused ? '재생' : '일시정지'" @click="togglePlay">
      <span v-if="paused" class="play-hint"><Icon name="play" /></span>
    </button>
    <section class="info" @keydown.esc="open = false">
      <h2>
        <button type="button" class="info-toggle" :aria-expanded="open" :aria-controls="detailId" @click="open = !open">
          <span class="profile">
            <span class="avatar" aria-hidden="true">{{ profile.initial }}</span>
            <span class="name">{{ profile.name }}</span>
          </span>
          <span class="title">{{ video.title }}</span>
        </button>
      </h2>
      <div v-show="open" :id="detailId" class="detail">
        <p class="reason">{{ reason }}</p>
        <div class="meta">
          <span>{{ profile.name }}</span>
          <time v-if="video.publishedAt" :datetime="video.publishedAt">{{ video.publishedAt.slice(0, 10) }}</time>
          <a v-if="video.sourceUrl" :href="video.sourceUrl" target="_blank" rel="noopener noreferrer" @click="emit('action', { type: 'click' })">기사 원문<span class="sr-only"> (새 탭)</span></a>
        </div>
        <div class="tags" aria-label="뉴스 주제">
          <span v-for="tag in video.newsTags" :key="tag.key">{{ tag.label }}</span>
        </div>
      </div>
    </section>
    <div class="actions">
      <button type="button" :aria-label="liked ? '좋아요 취소' : '좋아요'" :aria-pressed="liked" @click="emit('action', { type: 'like', on: !liked })">
        <Icon name="heart" :filled="liked" />
      </button>
      <button type="button" :aria-label="saved ? '저장 취소' : '저장'" :aria-pressed="saved" @click="emit('action', { type: 'save', on: !saved })">
        <Icon name="bookmark" :filled="saved" />
      </button>
      <button v-if="loadMedia && !failed" type="button" :aria-label="muted ? '소리 켜기' : '소리 끄기'" @click="toggleMute">
        <Icon :name="muted ? 'mute' : 'sound'" />
      </button>
    </div>
  </div>
</template>

<style scoped>
/* 영상은 화면 전체를 채우고, 정보는 배경 없이 영상 위에 겹친다. 가독성은 영상 하단 그라데이션과 텍스트 그림자로 확보한다. */
.video-card { --overlay-bottom: calc(var(--tab-h) + 8px + env(safe-area-inset-bottom)); position: relative; height: 100%; overflow: hidden; color: #fff; background: #17120f; }
.video-card::after { content: ''; position: absolute; inset: 45% 0 0; z-index: 1; pointer-events: none; background: linear-gradient(to bottom, rgb(0 0 0 / 0%), rgb(0 0 0 / 55%)); transition: inset 0.25s ease, opacity 0.25s ease; }
.video-card.open::after { inset: 20% 0 0; background: linear-gradient(to bottom, rgb(0 0 0 / 0%), rgb(0 0 0 / 72%) 55%); }
video { position: absolute; inset: 0; display: block; width: 100%; height: 100%; object-fit: cover; background: #17120f; }
.tap { position: absolute; inset: 0; z-index: 1; display: grid; place-items: center; padding: 0; border: 0; color: #fff; background: transparent; cursor: pointer; }
.tap:focus-visible { outline-offset: -4px; }
.play-hint { display: grid; place-items: center; width: 64px; height: 64px; border-radius: 50%; background: rgb(0 0 0 / 35%); }
.play-hint :deep(svg) { width: 30px; height: 30px; }
.info { position: absolute; right: 68px; bottom: var(--overlay-bottom); left: 0; z-index: 2; max-height: calc(100% - var(--overlay-bottom) - 64px); overflow-y: auto; overscroll-behavior: contain; padding: 0 0 4px 16px; text-shadow: 0 1px 3px rgb(0 0 0 / 70%); scrollbar-width: none; }
h2 { margin: 0; font-size: inherit; font-weight: inherit; }
.info-toggle { display: flex; width: 100%; flex-direction: column; gap: 8px; padding: 4px 0; border: 0; color: inherit; text-align: left; text-shadow: inherit; background: transparent; cursor: pointer; }
.profile { display: flex; align-items: center; gap: 8px; }
.avatar { display: grid; flex: none; place-items: center; width: 32px; height: 32px; border: 1.5px solid #fff; border-radius: 50%; color: #fff; font-size: 14px; font-weight: 700; text-shadow: none; background: #8a5a3c; }
.name { font-size: 14px; font-weight: 700; }
.title { display: -webkit-box; overflow: hidden; -webkit-line-clamp: 2; -webkit-box-orient: vertical; font-size: 15px; line-height: 1.4; }
.open .title { display: block; -webkit-line-clamp: unset; font-weight: 600; }
.detail { display: flex; flex-direction: column; gap: 6px; padding-top: 6px; }
p { margin: 0; }
.reason { color: #f3d9bc; font-size: 12px; }
.meta, .tags { display: flex; flex-wrap: wrap; gap: 5px 10px; font-size: 12px; color: rgb(255 255 255 / 88%); }
.meta a { color: inherit; text-decoration: underline; text-underline-offset: 3px; }
.tags span { padding: 2px 6px; border: 1px solid rgb(255 255 255 / 55%); border-radius: 8px; }
.actions { position: absolute; right: 8px; bottom: var(--overlay-bottom); z-index: 2; display: flex; flex-direction: column; gap: 8px; }
.actions button { display: grid; place-items: center; width: 44px; height: 44px; border: 0; border-radius: 50%; color: #fff; background: transparent; filter: drop-shadow(0 1px 3px rgb(0 0 0 / 70%)); }
.actions button[aria-pressed='true'] { color: #f3be91; }
.media-error { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 12px; }
.media-error button { padding: 8px 14px; border: 1px solid #d9c7b7; border-radius: 8px; color: inherit; background: transparent; }
@media (prefers-reduced-motion: reduce) { .video-card::after { transition: none; } }
</style>
