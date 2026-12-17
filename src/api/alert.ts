/**
 * lattae-alert(Django) 경계다. 푸시 토큰과 구독 종목만 다룬다.
 */
import type { AlertTargets } from '@/types'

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
