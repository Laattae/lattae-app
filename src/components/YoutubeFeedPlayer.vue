<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { claimYoutubePlayer, releaseYoutubePlayer, loadYoutubeApi, youtubeErrorMessage, type YoutubePlayer } from '@/feed/youtube-api'
import { createYoutubeControl } from '@/feed/youtube-control'
import { youtubeEnabled, setYoutubeEnabled } from '@/feed/youtube-consent'
import { requiresYoutubeConsent, youtubeWatchUrl } from '@/feed/media'
import type { FeedAction } from '@/feed/types'

const props = defineProps<{ videoId: string; title: string; active: boolean; loadMedia: boolean; poster?: string }>()
const emit = defineEmits<{ action: [action: FeedAction] }>()
const frame = ref<HTMLElement | null>(null), mount = ref<HTMLElement | null>(null)
const error = ref(''), loading = ref(false), blocked = ref(false)
const visibleRatio = ref(0)
let player: YoutubePlayer | undefined, control: ReturnType<typeof createYoutubeControl> | undefined
let observer: IntersectionObserver | undefined, generation = 0, disposed = false
let readyTimer: number | undefined
const originalUrl = youtubeWatchUrl(props.videoId)
function visibility() { control?.update({ active: props.active, visibleRatio: visibleRatio.value, foreground: !document.hidden }) }
function destroy() {
  generation++
  window.clearTimeout(readyTimer); readyTimer = undefined
  control?.destroy(); control = undefined
  if (player) { releaseYoutubePlayer(player); player.destroy(); player = undefined }
  loading.value = false
}
async function setup() {
  if (!youtubeEnabled.value || !props.loadMedia) { destroy(); return }
  if (player || loading.value || disposed) return
  const current = ++generation
  loading.value = true; error.value = ''; blocked.value = false
  try {
    const api = await loadYoutubeApi()
    await nextTick()
    if (disposed || current !== generation || !mount.value || !youtubeEnabled.value || !props.loadMedia) return
    const element = document.createElement('div')
    mount.value.replaceChildren(element)
    readyTimer = window.setTimeout(() => {
      if (current !== generation) return
      destroy(); error.value = '유튜브 플레이어의 응답이 지연되고 있습니다. 다시 시도해 주세요.'
    }, 15000)
    player = new api.Player(element, {
      videoId: props.videoId, width: '100%', height: '100%',
      playerVars: { autoplay: 0, playsinline: 1, controls: 1, origin: window.location.origin },
      events: {
        onReady(event) {
          if (disposed || current !== generation) return
          window.clearTimeout(readyTimer); readyTimer = undefined
          const iframe = event.target.getIframe()
          iframe.title = props.title
          iframe.referrerPolicy = 'strict-origin-when-cross-origin'
          iframe.allow = 'autoplay; encrypted-media; fullscreen; picture-in-picture'
          iframe.allowFullscreen = true
          control = createYoutubeControl(event.target, () => emit('action', { type: 'impression' }), () => claimYoutubePlayer(event.target))
          visibility(); control.ready(); loading.value = false
        },
        onStateChange(event) { if (!disposed && current === generation) control?.state(event.data) },
        onAutoplayBlocked() { if (!disposed && current === generation) { control?.blocked(); blocked.value = true } },
        onError(event) { if (!disposed && current === generation) { const message = youtubeErrorMessage(event.data); destroy(); error.value = message } },
      },
    })
  } catch { if (current === generation) { error.value = '유튜브 플레이어를 불러오지 못했습니다.'; loading.value = false } }
}
function retry() { destroy(); void setup() }
watch([() => props.loadMedia, youtubeEnabled], () => { void setup() })
watch([() => props.active, visibleRatio], visibility)
onMounted(() => {
  if (frame.value) {
    observer = new IntersectionObserver(entries => {
      visibleRatio.value = entries[0]?.intersectionRatio ?? 0
    }, { threshold: [0, .5, .6, 1] })
    observer.observe(frame.value)
  }
  document.addEventListener('visibilitychange', visibility)
  window.addEventListener('pagehide', stop)
  void setup()
})
function stop() { control?.update({ active: props.active, visibleRatio: 0, foreground: false }) }
onBeforeUnmount(() => { disposed = true; destroy(); observer?.disconnect(); document.removeEventListener('visibilitychange', visibility); window.removeEventListener('pagehide', stop) })
</script>

<template>
  <div class="youtube-media">
    <div ref="frame" class="youtube-frame">
      <img v-if="!youtubeEnabled && poster && !requiresYoutubeConsent(poster)" class="youtube-poster" :src="poster" alt="" decoding="async"/>
      <div v-if="!youtubeEnabled" class="player-message" :class="{ 'over-poster': poster && !requiresYoutubeConsent(poster) }">
        <p>유튜브 영상을 재생하려면 연결을 허용해 주세요.</p>
        <p class="muted">플레이어를 불러오면 Google에 접속 정보가 전달될 수 있습니다.</p>
        <button type="button" @click="setYoutubeEnabled(true)">유튜브 연결 허용</button>
      </div>
      <div v-else-if="error" class="player-message" role="alert"><p>{{ error }}</p><button type="button" @click="retry">다시 시도</button></div>
      <div v-show="youtubeEnabled && !error" ref="mount" class="youtube-mount"></div>
    </div>
    <div class="youtube-disclosure">
      <p v-if="loading" role="status">유튜브 플레이어를 불러오는 중입니다.</p>
      <p v-if="blocked" role="status">자동 재생이 제한됐습니다. 플레이어의 재생 버튼을 눌러 주세요.</p>
      <span>YouTube 제공</span>
      <a :href="originalUrl" target="_blank" rel="noopener noreferrer" @click="emit('action', {type:'click'})">유튜브에서 보기</a>
      <a href="https://www.youtube.com/t/terms" target="_blank" rel="noopener noreferrer">이용약관</a>
      <a href="https://policies.google.com/privacy" target="_blank" rel="noopener noreferrer">Google 개인정보처리방침</a>
      <button v-if="youtubeEnabled" type="button" @click="setYoutubeEnabled(false)">연결 끄기</button>
    </div>
  </div>
</template>

<style scoped>
.youtube-media { display: flex; flex: 1; flex-direction: column; min-height: 235px; background: #000; }
.youtube-frame { position: relative; flex: 1; min-height: 200px; min-width: 200px; }
.youtube-poster { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; opacity: .45; }
.player-message.over-poster { position: relative; background: rgb(0 0 0 / 35%); }
.youtube-mount { position: absolute; inset: 0; width: 100%; height: 100%; }
.youtube-mount :deep(iframe) { display: block; width: 100%; height: 100%; border: 0; }
.player-message { display: flex; min-height: 200px; height: 100%; flex-direction: column; align-items: center; justify-content: center; gap: 12px; padding: 20px; text-align: center; }
.player-message p { margin: 0; font-size: 14px; }
.player-message .muted { color: #d7c8bc; font-size: 12px; }
.player-message button { border: 1px solid #d7c8bc; border-radius: 8px; padding: 10px 14px; background: transparent; color: #fff; }
.youtube-disclosure { display: flex; flex: none; flex-wrap: wrap; gap: 6px 12px; padding: 8px 16px; color: #d7c8bc; font-size: 10px; line-height: 1.5; }
.youtube-disclosure p { flex-basis: 100%; margin: 0; }
.youtube-disclosure a, .youtube-disclosure button { color: inherit; text-decoration: underline; text-underline-offset: 2px; }
.youtube-disclosure button { border: 0; padding: 0; background: transparent; font: inherit; }
</style>
