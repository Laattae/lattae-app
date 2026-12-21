/**
 * lattae-api(Spring) 경계다. 로그인한 사용자 본인의 데이터만 다룬다.
 * 요청마다 Firebase ID 토큰을 Authorization: Bearer로 보낸다.
 */
import { currentGoogleUser } from '@/lib/auth'
import type { Portfolio } from '@/types'
import type { MindmapDays } from '../mindmap/types'

const baseUrl = (import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/$/, '')

/** API 주소가 설정돼 있을 때만 서버에 저장한다. 없으면 이 기기(localStorage)에 저장한다. */
export const serverEnabled = Boolean(baseUrl)

async function request(path: string, init: RequestInit = {}, expectedUid?: string): Promise<Response> {
  const user = await currentGoogleUser()
  if (!user) throw new Error('로그인이 필요합니다')
  if (expectedUid && user.uid !== expectedUid) throw new Error('계정이 변경되었습니다.')
  const token = await user.getIdToken()
  if ((await currentGoogleUser())?.uid !== user.uid) throw new Error('계정이 변경되었습니다.')
  return fetch(`${baseUrl}${path}`, {
    ...init,
    headers: { ...init.headers, Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
  })
}

/** 저장된 포트폴리오. 아직 없으면 null이다. */
export async function fetchPortfolio(expectedUid?: string): Promise<Portfolio | null> {
  const res = await request('/api/me/portfolio', {}, expectedUid)
  if (res.status === 404) return null
  if (!res.ok) throw new Error(`fetchPortfolio ${res.status}`)
  return (await res.json()) as Portfolio
}

export async function putPortfolio(portfolio: Portfolio, expectedUid?: string): Promise<void> {
  const res = await request('/api/me/portfolio', { method: 'PUT', body: JSON.stringify(portfolio) }, expectedUid)
  if (!res.ok) throw new Error(`putPortfolio ${res.status}`)
}

/** 급등 알림함 한 건(lattae-api GET /api/me/alerts). 내 종목 · 내 기준 % · 종목을 넣은 뒤의 급변만 온다. */
export interface InboxAlert {
  moveId: string
  code: string
  name: string
  direction: 'up' | 'down'
  changePct: number
  thresholdPct: number
  /** 내 기준 칸에 닿아 푸시가 나간 시각 */
  alertedAt: string
  tradingDate: string
  scope: string
  causeStatus: string
  causeSummary: string
  /** 시뮬레이터 · 수동 트리거로 만든 급변(테스트 기간에만 온다) */
  simulated: boolean
}

export async function fetchAlerts(days = 30, expectedUid?: string): Promise<InboxAlert[]> {
  const res = await request(`/api/me/alerts?days=${days}`, {}, expectedUid)
  if (!res.ok) throw new Error(`fetchAlerts ${res.status}`)
  return ((await res.json()) as { alerts: InboxAlert[] }).alerts
}

export async function fetchMindmap(days: MindmapDays, expectedUid: string): Promise<unknown> {
  const res = await request(`/api/me/mindmap?days=${days}`, { signal: AbortSignal.timeout(15_000) }, expectedUid)
  if (!res.ok) throw new Error(`fetchMindmap ${res.status}`)
  return res.json()
}

/** 피드 반응 한 건. eventId가 같으면 서버는 한 번만 저장한다. */
export async function sendReelEvent(event: {
  eventId: string
  cardId: string
  code: string
  type: 'like' | 'save' | 'skip'
  on: boolean
}): Promise<void> {
  const res = await request('/api/me/reel-events', { method: 'POST', body: JSON.stringify(event) })
  if (!res.ok) throw new Error(`sendReelEvent ${res.status}`)
}

/** 종목별 피드 선호 점수(야간 배치가 계산). 높을수록 피드 앞쪽에 둔다. */
export async function fetchAffinity(): Promise<Record<string, number>> {
  const res = await request('/api/me/feed/affinity')
  if (!res.ok) throw new Error(`fetchAffinity ${res.status}`)
  return (await res.json()) as Record<string, number>
}
