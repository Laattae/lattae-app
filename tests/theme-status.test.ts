import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import {
  asOfLabel, breadth, groupsForKeyword, parseMarketGroups, pickHeldGroups, pickSelectedGroups, toggleGroupKeyword, trendLabel,
} from '../src/lib/theme-status.ts'
import { createMarketClient } from '../src/api/market.ts'

const raw = (over: Record<string, unknown> = {}) => ({
  group: 'sector:반도체', kind: 'sector', name: '반도체', members: 13, live: 12, avgPct: 1.8, avg5mPct: 0.2,
  up: 9, down: 1, up5m: 0, down5m: 0, marketPct: 0.4, relPct: 1.4,
  leadersUp: [{ code: '000660', name: 'SK하이닉스', changePct: 3.2 }], leadersDown: [],
  memberCodes: ['005930', '000660', '042700'], memberMoves: { '000660': 3.2, bad: 'x' }, asOf: '2026-12-21T03:15:00+00:00',
  ...over,
})
const body = {
  groups: [
    raw(),
    raw({ group: 'theme:AI·데이터센터', kind: 'theme', name: 'AI·데이터센터', avgPct: -2.1, up: 1, down: 4, live: 5,
      memberCodes: ['000660', '012450'], memberMoves: {} }),
    raw({ group: 'sector:바이오·제약', name: '바이오·제약', memberCodes: ['068270'], avgPct: 0.2 }),
    raw({ group: 'theme:ADC·비만치료제', kind: 'theme', name: 'ADC·비만치료제', memberCodes: ['068270'] }),
    { group: 'sector:망가짐', kind: 'sector', name: '망가짐' },   // 숫자가 없다 → 버린다
  ],
  marketPct: 0.4, asOf: '2026-12-21T03:15:00+00:00',
}

describe('관심 테마 현황', () => {
  const { groups } = parseMarketGroups(body)

  it('서버 값만 받고 모양이 틀린 그룹은 버린다', () => {
    assert.equal(groups.length, 4)
    assert.deepEqual(groups[0]!.memberMoves, { '000660': 3.2 })
    assert.equal(parseMarketGroups({}).groups.length, 0)
    assert.equal(parseMarketGroups(null).marketPct, null)
  })

  it('내 종목이 든 그룹을 든 종목 수 → 테마 → 움직임 순으로 고른다', () => {
    const held = pickHeldGroups(groups, ['000660', '012450'])
    assert.deepEqual(held.map((x) => x.group.key), ['theme:AI·데이터센터', 'sector:반도체'])
    assert.deepEqual(held[0]!.held, [{ code: '000660', changePct: null }, { code: '012450', changePct: null }])
    assert.deepEqual(held[1]!.held, [{ code: '000660', changePct: 3.2 }])
    assert.deepEqual(pickHeldGroups(groups, []), [])
  })

  it('온보딩 키워드와 그룹 이름을 같은 그룹으로 본다', () => {
    assert.deepEqual(groupsForKeyword(groups, '바이오'), ['sector:바이오·제약', 'theme:ADC·비만치료제'])
    assert.deepEqual(groupsForKeyword(groups, 'AI · 데이터센터'), ['theme:AI·데이터센터'])
    assert.deepEqual(pickSelectedGroups(groups, ['반도체', '바이오', '바이오·제약', '없는키워드']).map((g) => g.key),
      ['sector:반도체', 'sector:바이오·제약', 'theme:ADC·비만치료제'])
  })

  it('테마를 켜면 이름을 더하고, 끄면 그 그룹을 가리키던 키워드를 모두 뺀다', () => {
    const ai = groups.find((g) => g.key === 'theme:AI·데이터센터')!
    const bio = groups.find((g) => g.key === 'sector:바이오·제약')!
    assert.deepEqual(toggleGroupKeyword(groups, ['반도체'], ai), ['반도체', 'AI·데이터센터'])
    assert.deepEqual(toggleGroupKeyword(groups, ['바이오', '바이오·제약', '반도체'], bio), ['반도체'])
  })

  it('상승 · 보합 · 하락과 흐름 한 마디', () => {
    assert.deepEqual(breadth(groups[0]!), { up: 9, down: 1, flat: 2 })
    assert.equal(trendLabel(groups[0]!), '동반 상승')
    assert.equal(trendLabel(groups[1]!), '동반 하락')
    assert.equal(trendLabel({ ...groups[0]!, up: 3, down: 3 }), '혼조')
    assert.equal(trendLabel({ ...groups[0]!, live: 0 }), '체결 없음')
  })

  it('장중이면 시각, 오래됐으면 날짜와 마지막 체결 기준', () => {
    const t = Date.parse('2026-12-21T03:15:00+00:00')
    assert.equal(asOfLabel('2026-12-21T03:15:00+00:00', t + 60_000), '12:15 기준')
    assert.match(asOfLabel('2026-12-19T06:30:00+00:00', t), /^12\. 19\. 15:30 마지막 체결 기준$/)
    assert.equal(asOfLabel(null, t), '')
  })
})

describe('market client', () => {
  it('공개 주소를 부르고 캐시하며, fresh면 다시 받는다', async () => {
    const urls: string[] = []
    const client = createMarketClient('https://alert.example.com/', async (url) => { urls.push(url); return { ok: true, status: 200, json: async () => body } })
    assert.equal((await client.groups()).groups.length, 4)
    await client.groups()
    assert.deepEqual(urls, ['https://alert.example.com/v1/market/groups'])
    await client.groups(true)
    assert.equal(urls.length, 2)
  })
  it('서버 오류는 예외다', async () => {
    const client = createMarketClient('https://a', async () => ({ ok: false, status: 503, json: async () => ({}) }))
    await assert.rejects(client.groups(), /market 503/)
  })
})
