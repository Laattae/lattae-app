/**
 * 휴대폰 앱(PWA) 설치.
 * - 안드로이드 크롬 등: 브라우저가 주는 beforeinstallprompt를 붙잡아 두었다가 버튼으로 설치 창을 띄운다.
 * - iPhone · iPad 사파리: 설치 API가 없다. 공유 버튼 → 홈 화면에 추가를 안내한다.
 * 설치 안내 창은 온보딩을 마친 직후 한 번 띄우고, "더 이상 안 보기"를 누르면 이 기기에서는 다시 띄우지 않는다.
 */
import { ref } from 'vue'

interface InstallPromptEvent extends Event {
  prompt(): Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

export const DISMISS_KEY = 'lattae-install-guide-dismissed'

export type Platform = 'ios' | 'android' | 'other'

export function platformOf(ua: string): Platform {
  if (/iPhone|iPad|iPod/.test(ua)) return 'ios'
  if (/Android/.test(ua)) return 'android'
  return 'other'
}

export function isStandalone(): boolean {
  return window.matchMedia?.('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true
}

let deferred: InstallPromptEvent | null = null
/** 버튼으로 바로 설치할 수 있는가(브라우저가 설치 창을 허락했을 때만 true). */
export const canInstall = ref(false)
/** 설치 안내 창을 띄울지(App.vue가 그린다). */
export const guideOpen = ref(false)

/** 앱 시작 때 한 번. 이벤트는 페이지가 뜰 때 한 번 오므로 화면이 생기기 전에 받아 둔다. */
export function captureInstallPrompt(): void {
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault()   // 브라우저 기본 띠 대신 우리 버튼으로 띄운다
    deferred = event as InstallPromptEvent
    canInstall.value = true
  })
  window.addEventListener('appinstalled', () => {
    deferred = null
    canInstall.value = false
    guideOpen.value = false
  })
}

/** 설치 창을 띄운다. 설치했으면 true. 이벤트는 한 번만 쓸 수 있다. */
export async function promptInstall(): Promise<boolean> {
  if (!deferred) return false
  const event = deferred
  deferred = null
  canInstall.value = false
  await event.prompt()
  return (await event.userChoice).outcome === 'accepted'
}

export function guideDismissed(storage: Pick<Storage, 'getItem'> = localStorage): boolean {
  return storage.getItem(DISMISS_KEY) === '1'
}

export function dismissGuide(storage: Pick<Storage, 'setItem'> = localStorage): void {
  storage.setItem(DISMISS_KEY, '1')
  guideOpen.value = false
}

/** 온보딩 직후: 이미 앱으로 열었거나 다시 안 보기로 했으면 띄우지 않는다. */
export function shouldOfferGuide(standalone: boolean, dismissed: boolean): boolean {
  return !standalone && !dismissed
}

export function offerGuide(): void {
  if (shouldOfferGuide(isStandalone(), guideDismissed())) guideOpen.value = true
}

/** 마이페이지에서 직접 열 때는 "다시 안 보기"와 상관없이 연다. */
export function openGuide(): void {
  guideOpen.value = true
}
