import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { createExplanationEvent } from '../src/explain/events.ts'
import { formatWhen } from '../src/lib/format.ts'
import { isLiveMoveId, toMoveView, type AlertMove } from '../src/explain/live.ts'

const alertMove = (over: Partial<AlertMove> = {}): AlertMove => ({
  moveId: '6f9619ff-8b86-d011-b42d-00cf4fc964ff', code: '005930', name: '삼성전자', changePct: 6.31, price: 61200,
  direction: 'up', tradingDate: '2026-12-17', scope: 'STOCK', causeType: 'STOCK', causeStatus: 'CONFIRMED',
  causeSummary: '공급계약 공시', causeDetails: ['장중 14:10 공시가 나왔습니다.'],
  evidence: [
    { docId: 'd1', source: 'dart', title: '단일판매 공급계약', url: 'https://dart', publishedAt: '2026-12-17T05:10:00Z' },
    { docId: 'n1', source: 'HANKYUNG', title: '기사', url: 'https://hk', publishedAt: null, role: 'context', importance: 0.2, reason: '배경' },
  ],
  explainVersion: 2, generator: 'nightly-llm', explanationRunId: '11111111-2222-3333-4444-555555555555', ...over,
})

describe('live move explanation', () => {
  it('only treats UUID ids as live moves', () => {
    assert.equal(isLiveMoveId('6f9619ff-8b86-d011-b42d-00cf4fc964ff'), true)
    assert.equal(isLiveMoveId('mv-005930'), false)
  })
  it('maps lattae-alert fields and keeps provenance', () => {
    const view = toMoveView(alertMove(), 25)
    assert.equal(view.provenance, 'live')
    assert.equal(view.explanationRunId, '11111111-2222-3333-4444-555555555555')
    assert.equal(view.causeType, 'stock')
    assert.equal(view.scope, 'stock')
    assert.equal(view.weight, 25)
    assert.deepEqual(view.sources.map((s) => [s.id, s.role, s.publisher]), [['d1', 'primary', '공시'], ['n1', 'context', '한국경제']])
    assert.equal(view.sources[1]!.reason, '배경')
    assert.equal(view.sources[0]!.importance, null)   // 서버가 관련도를 주지 않으면 지어내지 않는다
    assert.equal(view.sources[1]!.importance, 0.2)
  })
  it('shows unconfirmed explanations as unknown cause', () => {
    assert.equal(toMoveView(alertMove({ causeType: 'STOCK', causeStatus: 'UNCONFIRMED' }), null).causeType, 'unknown')
    assert.equal(toMoveView(alertMove({ causeSummary: '' }), null).summary, null)
    assert.equal(toMoveView(alertMove({ price: null }), null).close, null)
  })

  it('shows sector-flow evidence (MARKET) with its role and label', () => {
    const view = toMoveView(alertMove({
      causeType: 'THEME', causeStatus: 'PARTIAL',
      evidence: [
        { docId: 'MARKET-sector:반도체', source: 'MARKET', title: '반도체 업종도 함께 올랐습니다(다른 12종목 중 8종목, 평균 +3.0%).', url: '', publishedAt: '2026-12-21T05:37:00Z', role: 'primary', sourceLabel: '업종 흐름' },
        { docId: 'DART-9', source: 'DART', title: '임원ㆍ주요주주특정증권등소유상황보고서', url: 'https://dart', role: 'context' },
      ],
    }), null)
    assert.deepEqual(view.sources.map((s) => [s.publisher, s.role]), [['업종 흐름', 'primary'], ['공시', 'context']])
    assert.equal(view.causeType, 'theme')
  })

  it('labels the premarket factor card', () => {
    const view = toMoveView(alertMove({
      causeType: 'THEME', causeStatus: 'PARTIAL',
      evidence: [{ docId: 'PREMARKET-2026-12-22-sector:자동차', source: 'PREMARKET', title: '기아 CES 2027 로보틱스 계획 발표 기대', url: '', role: 'supporting', sourceLabel: '장 전 정리' }],
    }), null)
    assert.deepEqual(view.sources.map((s) => [s.publisher, s.role]), [['장 전 정리', 'supporting']])
  })
})

describe('evidence without a publication time', () => {
  it('never throws while rendering (a throw blanks the whole detail screen)', () => {
    for (const at of ['', null, undefined, 'not-a-date']) assert.equal(formatWhen(at), '')
    assert.match(formatWhen('2026-12-22T01:00:00Z'), /10:00/)
    const view = toMoveView(alertMove({
      causeStatus: 'PARTIAL',
      evidence: [{ docId: 'FACT-flow-F1', source: 'FACT', title: '오늘 외국인 -11.6억원', url: '', publishedAt: null, role: 'primary', sourceLabel: '수급' }],
    }), null)
    assert.deepEqual(view.sources.map((s) => [s.publisher, formatWhen(s.publishedAt)]), [['수급', '']])
  })
})

describe('explanation evaluation events', () => {
  it('carries the generation record for live explanations', () => {
    const view = toMoveView(alertMove(), null)
    const e = createExplanationEvent(view, 'feedback', 'sess', 3, { value: 'up' }, new Date('2026-12-18T00:00:00Z'))
    assert.deepEqual([e.provenance, e.explanationRunId, e.explainVersion, e.generator, e.value, e.evidenceId, e.sequence, e.occurredAt],
      ['live', '11111111-2222-3333-4444-555555555555', 2, 'nightly-llm', 'up', null, 3, '2026-12-18T00:00:00.000Z'])
    const click = createExplanationEvent(view, 'evidence_click', 'sess', 4, { evidenceId: 'd1' })
    assert.equal(click.evidenceId, 'd1')
    assert.equal(click.value, null)
  })
  it('never attaches generation metadata to mock explanations', () => {
    const mock = { ...toMoveView(alertMove(), null), provenance: 'mock' as const }
    const e = createExplanationEvent(mock, 'impression', 'sess', 0)
    assert.deepEqual([e.provenance, e.explanationRunId, e.explainVersion, e.generator], ['mock', null, null, null])
    assert.equal(createExplanationEvent(mock, 'feedback', 'sess', 1).value, 'none')
  })
})

describe('evidence shown on the move detail', async () => {
  const { causalSources, relevancePct } = await import('../src/lib/sources.ts')
  const src = (id: string, role: 'primary' | 'supporting' | 'context', importance: number | null) =>
    ({ id, title: id, publisher: '', publishedAt: '', url: '', role, importance })
  it('drops background (context) items and orders by role then relevance', () => {
    const out = causalSources([src('c', 'context', 0.9), src('s1', 'supporting', 0.35), src('p', 'primary', 0.45), src('s2', 'supporting', 0.6)])
    assert.deepEqual(out.map((s) => s.id), ['p', 's2', 's1'])
  })
  it('shows relevance as a 0-100 percentage only when the server gave one', () => {
    assert.equal(relevancePct(src('a', 'primary', 0.853)), 85)
    assert.equal(relevancePct(src('b', 'primary', null)), null)
  })
})
