/** 급변 원인 설명 평가 이벤트(노출 · 근거 클릭 · 도움 됨/안 됨). lattae-api /api/me/explanations/events 계약. */
import type { MoveView } from '../types.ts'

export type ExplanationEventType = 'impression' | 'evidence_click' | 'feedback'

export interface ExplanationEvent {
  eventId: string
  sessionId: string
  moveId: string
  explanationRunId: string | null
  explainVersion: number | null
  generator: string | null
  provenance: 'live' | 'mock'
  type: ExplanationEventType
  value: 'up' | 'down' | 'none' | null
  evidenceId: string | null
  occurredAt: string
  sequence: number
}

export function createExplanationEvent(move: MoveView, type: ExplanationEventType, sessionId: string, sequence: number,
  extra: { value?: 'up' | 'down' | 'none'; evidenceId?: string } = {}, now = new Date()): ExplanationEvent {
  const live = move.provenance === 'live'
  return {
    eventId: crypto.randomUUID(), sessionId, moveId: move.id,
    // 예시 데이터에는 실제 생성 기록이 없다. 있는 것처럼 보내지 않는다.
    explanationRunId: live ? move.explanationRunId ?? null : null,
    explainVersion: live ? move.explainVersion ?? null : null,
    generator: live ? move.generator ?? null : null,
    provenance: live ? 'live' : 'mock', type,
    value: type === 'feedback' ? extra.value ?? 'none' : null,
    evidenceId: type === 'evidence_click' ? (extra.evidenceId ?? '').slice(0, 100) || 'unknown' : null,
    occurredAt: now.toISOString(), sequence,
  }
}
