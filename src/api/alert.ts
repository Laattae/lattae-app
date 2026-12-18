/**
 * lattae-alert(Django) 경계다. 푸시 토큰 · 구독 종목, 그리고 급변 상세(실제 원인 설명)를 다룬다.
 */
import type { AlertTargets, MoveView } from '@/types'
import { isLiveMoveId, toMoveView, type AlertMove } from '@/explain/live'

const baseUrl = (import.meta.env.VITE_ALERT_BASE_URL ?? 'http://localhost:8000').replace(/\/$/, '')

/** 종목마다 기준 토픽 하나를 구독한다. 기준(thresholds)이 없는 종목은 서버 기본값(7%)이다. */
export async function registerDevice(token: string, targets: AlertTargets): Promise<void> {
  const res = await fetch(`${baseUrl}/v1/devices`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token, codes: targets.codes, thresholds: targets.thresholds }),
  })
  if (!res.ok) throw new Error(`registerDevice ${res.status}`)
}

export async function unregisterDevice(token: string): Promise<void> {
  const res = await fetch(`${baseUrl}/v1/devices/${encodeURIComponent(token)}`, { method: 'DELETE' })
  if (!res.ok) throw new Error(`unregisterDevice ${res.status}`)
}

/**
 * 실제 급변 상세(GET /v1/moves/{id}). UUID가 아니면 undefined(예시 데이터로 넘긴다),
 * 서버에 없으면 null, 네트워크 · 서버 오류는 예외다(화면이 '다시 시도'를 보여 준다).
 */
export async function fetchLiveMove(id: string, weightOf: (code: string) => number | null): Promise<MoveView | null | undefined> {
  if (!isLiveMoveId(id)) return undefined
  const res = await fetch(`${baseUrl}/v1/moves/${encodeURIComponent(id)}`)
  if (res.status === 404) return null
  if (!res.ok) throw new Error(`fetchLiveMove ${res.status}`)
  const move = (await res.json()) as AlertMove
  return toMoveView(move, weightOf(move.code))
}
