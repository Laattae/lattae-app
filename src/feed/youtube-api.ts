export interface YoutubePlayer {
  playVideo(): void
  pauseVideo(): void
  mute(): void
  destroy(): void
  getIframe(): HTMLIFrameElement
}
export interface YoutubeApi {
  Player: new (element: HTMLElement, options: {
    videoId: string
    width: string
    height: string
    playerVars: { autoplay: number; playsinline: number; controls: number; origin: string }
    events: {
      onReady(event: { target: YoutubePlayer }): void
      onStateChange(event: { data: number }): void
      onError(event: { data: number }): void
      onAutoplayBlocked(): void
    }
  }) => YoutubePlayer
}
declare global {
  interface Window { YT?: YoutubeApi; onYouTubeIframeAPIReady?: () => void }
}

let pending: Promise<YoutubeApi> | undefined
let current: YoutubePlayer | undefined
export function claimYoutubePlayer(player: YoutubePlayer): void {
  if (current && current !== player) current.pauseVideo()
  current = player
}
export function releaseYoutubePlayer(player: YoutubePlayer): void {
  if (current === player) current = undefined
}

/** Called only after the user enabled the YouTube integration. */
export function loadYoutubeApi(): Promise<YoutubeApi> {
  if (window.YT?.Player) return Promise.resolve(window.YT)
  if (pending) return pending
  pending = new Promise<YoutubeApi>((resolve, reject) => {
    const script = document.createElement('script')
    const previous = window.onYouTubeIframeAPIReady
    const timer = window.setTimeout(() => fail(), 15000)
    function cleanup() { window.clearTimeout(timer); script.onerror = null }
    function fail() {
      cleanup(); pending = undefined; script.remove()
      if (window.onYouTubeIframeAPIReady === ready) window.onYouTubeIframeAPIReady = previous
      reject(new Error('유튜브 플레이어를 불러오지 못했습니다.'))
    }
    function ready() {
      cleanup()
      try { previous?.() } finally {
        if (window.YT?.Player) resolve(window.YT)
        else fail()
      }
    }
    window.onYouTubeIframeAPIReady = ready
    script.src = 'https://www.youtube.com/iframe_api'
    script.async = true
    script.referrerPolicy = 'strict-origin-when-cross-origin'
    script.onerror = fail
    document.head.append(script)
  })
  return pending
}

export function youtubeErrorMessage(code: number): string {
  if (code === 100) return '삭제되었거나 비공개로 전환된 영상입니다.'
  if (code === 101 || code === 150) return '채널에서 외부 재생을 허용하지 않는 영상입니다.'
  if (code === 153) return '유튜브가 서비스 출처를 확인하지 못해 재생할 수 없습니다.'
  return '유튜브 영상을 재생할 수 없습니다. 잠시 후 다시 시도해 주세요.'
}
