import { it } from 'node:test'
import assert from 'node:assert/strict'
import { parseMarketGroups, parseInvestorFlow, investorFlowRows } from '../src/lib/theme-status.ts'

const now = Date.parse('2026-12-21T03:30:00Z')
const flow = () => ({ tradingDate: '2026-12-21', fetchedAt: '2026-12-21T03:29:00Z', source: 'KIWOOM_KA10059', unit: 'KRW_100M',
  personalNetBuy: 125.4, institutionNetBuy: -80.2, foreignNetBuy: 0, coveredMembers: 2, totalMembers: 2, status: 'available', provisional: true })

it('displays signed investor net-buy amounts in eok, preserving a genuinely reported zero', () => {
  assert.deepEqual(investorFlowRows(parseInvestorFlow(flow(), now), now).map(r => [r.label, r.value, r.direction]),
    [['개인', '+125.4억', 'up'], ['기관', '−80.2억', 'down'], ['외국인', '0.0억', 'flat']])
})

it('missing, partial, invalid-unit and stale-day flows show unknown, never invented zeroes', () => {
  for (const input of [undefined, null, { ...flow(), status: 'unavailable', coveredMembers: 1 },
    { ...flow(), foreignNetBuy: null }, { ...flow(), unit: 'PERCENT' }, { ...flow(), tradingDate: '2026-12-20' },
    { ...flow(), fetchedAt: '2026-12-20T00:00:00Z' }, { ...flow(), institutionNetBuy: Number.NaN }]) {
    const rows = investorFlowRows(parseInvestorFlow(input, now), now)
    assert.ok(rows.every(r => r.value === '미확인' && r.direction === 'unknown'))
  }
})

it('says individuals are counted after the close instead of showing 0', () => {
  const rows = investorFlowRows(parseInvestorFlow({ ...flow(), personalNetBuy: null }, now), now)
  assert.deepEqual(rows.map(r => r.value), ['마감 후 집계', '−80.2억', '0.0억'])
})

it('uses Korea’s trading date and checks freshness again when a cached card is formatted', () => {
  const parsed = parseInvestorFlow(flow(), now)
  assert.equal(investorFlowRows(parsed, Date.parse('2026-12-21T15:01:00Z'))[0]!.value, '미확인')
  assert.equal(parseInvestorFlow({ ...flow(), tradingDate: '2026-12-22', fetchedAt: '2026-12-21T15:00:00Z' }, Date.parse('2026-12-21T15:01:00Z'))?.tradingDate, '2026-12-22')
})

it('forwards validated investor flows with existing market groups without calculating them from stock prices', () => {
  const group = { group: 'sector:반도체', kind: 'sector', name: '반도체', members: 2, live: 2, avgPct: 3, avg5mPct: 1,
    up: 2, down: 0, relPct: 2, leadersUp: [], leadersDown: [], memberCodes: ['005930', '000660'], memberMoves: {},
    asOf: '2026-12-21T03:30:00Z', investorFlow: flow() }
  const body = parseMarketGroups({ groups: [group], marketPct: 1, asOf: group.asOf }, now)
  assert.equal(body.groups[0]!.investorFlow?.personalNetBuy, 125.4)
  assert.equal(parseMarketGroups({ groups: [{ ...group, investorFlow: undefined }] }, now).groups[0]!.investorFlow, null)
})
