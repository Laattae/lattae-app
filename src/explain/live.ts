/**
 * lattae-alert GET /v1/moves/{id}(실제 급변 · 원인 설명) → 앱 화면 모델.
 * provenance='live'와 설명 실행 기록 id(explanationRunId)를 함께 둔다.
 */
import type { CauseType, MoveScope, MoveView, Source, SourceRole } from '../types.ts'
import { stockDisplayName } from '../lib/stock-name.ts'

export interface AlertMove {
  source?: string
  provenance?: string
  simulated?: boolean
  moveId: string
  code: string
  name: string
  changePct: number
  price: number | null
  direction: 'up' | 'down'
  tradingDate: string
  scope: string
  causeType: 'MARKET' | 'THEME' | 'STOCK' | 'UNKNOWN' | ''
  causeStatus: string
  causeSummary: string
  causeDetails: string[]
  evidence: { docId: string; source: string; title: string; url: string; publishedAt?: string | null; role?: string; sourceLabel?: string | null; importance?: number; reason?: string }[]
  explainVersion: number
  generator: string
  explanationRunId: string | null
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
export const isLiveMoveId = (id: string) => UUID.test(id)

const CAUSE: Record<string, CauseType> = { MARKET: 'market', THEME: 'theme', STOCK: 'stock', UNKNOWN: 'unknown' }
const PUBLISHER: Record<string, string> = { dart: '공시', DART: '공시', HANKYUNG: '한국경제', hk: '한국경제', gnews: '뉴스', MARKET: '업종 흐름', PREMARKET: '장 전 정리' }
const ROLES: SourceRole[] = ['primary', 'supporting', 'context']

export function toMoveView(m: AlertMove, weight: number | null): MoveView {
  const scope = m.scope.toLowerCase()
  const sources: Source[] = m.evidence.map((e, i) => ({
    id: e.docId,
    title: e.title,
    // MARKET: 업종·테마 동반 등락(market-state 수치). 문서가 아니라 링크가 없고, 라벨은 '업종 흐름' · '테마 흐름'
    // MARKET(업종 흐름)·PREMARKET(장 전 정리)은 문서가 아니라 계산·정리 결과라 서버가 붙인 라벨을 그대로 쓴다
    publisher: ((e.source === 'MARKET' || e.source === 'PREMARKET') && e.sourceLabel) || PUBLISHER[e.source] || e.source,
    publishedAt: e.publishedAt ?? '',
    url: e.url,
    // 실시간 설명의 근거는 역할 · 중요도가 없다. 순서대로 첫 근거를 원인 근거로, 나머지를 뒷받침으로 둔다.
    role: ROLES.includes(e.role as SourceRole) ? (e.role as SourceRole) : i === 0 ? 'primary' : 'supporting',
    importance: typeof e.importance === 'number' ? e.importance : Math.max(0, 1 - i * 0.1),
    ...(e.reason ? { reason: e.reason } : {}),
  }))
  // 근거를 확인하지 못한 설명(UNCONFIRMED)은 원인 유형이 있어도 '원인 미확인'으로 보여 준다.
  const causeType = m.causeStatus === 'UNCONFIRMED' ? 'unknown' : CAUSE[m.causeType] ?? 'unknown'
  return {
    id: m.moveId, code: m.code, name: stockDisplayName(m.code, m.name), reelId: '', changePct: m.changePct, close: m.price,
    scope: scope === 'market' || scope === 'theme' || scope === 'stock' ? (scope as MoveScope) : null,
    causeType, summary: m.causeSummary || null, details: m.causeDetails ?? [], sources, relatedCodes: [],
    asOfLabel: `${m.tradingDate} 기준`, weight, related: [], vote: null,
    stage: m.causeStatus === 'CONFIRMED' ? 'final' : 'nearest',
    provenance: 'live', explanationRunId: m.explanationRunId, explainVersion: m.explainVersion, generator: m.generator || null,
  }
}
