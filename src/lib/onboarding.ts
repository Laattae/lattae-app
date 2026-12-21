/**
 * 첫 화면(회원가입 직후): 지켜볼 종목 고르기. 비중은 묻지 않고 고른 수로 나눈다(종목 연결 화면에서 고친다).
 */
import { DEFAULT_ALERT_PCT, type Holding, type Portfolio } from '../types.ts'

/** 많이 찾는 종목(실시간 감시 대상 대형주). 이름 · 감시 여부는 종목 마스터에서 다시 받아 보인다. */
export const POPULAR_CODES = ['005930', '000660', '373220', '005380', '035420', '035720', '068270', '012450']

export interface Pick { code: string; name: string; alertMonitored?: boolean }

export function togglePick(picks: Pick[], stock: Pick): Pick[] {
  return picks.some((p) => p.code === stock.code) ? picks.filter((p) => p.code !== stock.code) : [...picks, stock]
}

/** n개를 고르게 나눈 정수 비중(합이 100을 넘지 않는다). 서버 검증은 0~100이다. */
export function evenWeight(n: number): number {
  return n > 0 ? Math.max(1, Math.floor(100 / n)) : 0
}

/**
 * 저장할 포트폴리오. 이미 있던 종목은 비중 · 알림 기준을 그대로 두고, 처음 고를 때(기존이 없으면)는 고르게 나눈다.
 * 키워드는 그대로 둔다(홈 관심 테마 카드에서 고른다).
 */
export function buildPortfolio(picks: Pick[], existing: Portfolio | null, notificationsEnabled: boolean): Portfolio {
  const before = new Map((existing?.holdings ?? []).map((h) => [h.code, h]))
  const fresh = picks.filter((p) => !before.has(p.code))
  const used = picks.reduce((sum, p) => sum + (before.get(p.code)?.weight ?? 0), 0)
  const share = existing ? Math.max(1, Math.floor(Math.max(0, 100 - used) / Math.max(1, fresh.length))) : evenWeight(picks.length)
  const holdings: Holding[] = picks.map((p) => before.get(p.code) ?? { code: p.code, weight: share, alertPct: DEFAULT_ALERT_PCT })
  return { holdings, keywords: existing?.keywords ?? [], notificationsEnabled }
}

/** 버튼 글자: 고른 게 없으면 무엇을 할지, 있으면 몇 개인지. */
export function submitLabel(count: number, editing: boolean): string {
  if (!count) return '종목을 골라 주세요'
  return editing ? `${count}개 저장` : `${count}개 지켜보기`
}

/** iPhone · iPad 사파리에서 홈 화면에 추가하기 전에는 푸시를 받을 수 없다. */
export function needsHomeScreen(ua: string, standalone: boolean): boolean {
  return /iPhone|iPad|iPod/.test(ua) && !standalone
}
