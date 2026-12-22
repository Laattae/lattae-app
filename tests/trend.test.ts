import { it } from 'node:test'
import assert from 'node:assert/strict'
import { createMarketClient } from '../src/api/market.ts'
import { clock, linePath, nearestIndex, parseTrend, pctTicks, sessionRange, type TrendPoint } from '../src/lib/trend.ts'

const at = (t: string) => Date.parse(`2026-12-22T${t}:00+09:00`)
const p = (t: string, avgPct: number, marketPct: number | null = 0): TrendPoint => ({ at: at(t), avgPct, marketPct })

it('drops malformed rows and keeps missing market values missing', () => {
  const t = parseTrend({ tradingDate: '2026-12-22', intraday: [{ at: '2026-12-22T00:10:00Z', avgPct: 1, marketPct: null }, { at: 'x', avgPct: 1 },
    { at: '2026-12-22T00:05:00Z', avgPct: 2, marketPct: 0.1 }, { at: '2026-12-22T00:15:00Z', avgPct: 'no' }, null], daily: [{ day: '2026-12-21', avgPct: 1 }, { day: 'bad', avgPct: 1 }] })
  assert.deepEqual(t.intraday.map((x) => [clock(x.at), x.avgPct, x.marketPct]), [['09:05', 2, 0.1], ['09:10', 1, null]])
  assert.deepEqual(t.daily, [{ day: '2026-12-21', avgPct: 1, marketPct: null }])
  assert.deepEqual(parseTrend(null), { tradingDate: null, intraday: [], daily: [] })
})

it('breaks the line where nothing was recorded instead of drawing through it', () => {
  const path = (pts: TrendPoint[], v = (x: TrendPoint): number | null => x.avgPct) => linePath(pts, v, () => 0, () => 0).replace(/[^ML]/g, '')
  assert.equal(path([p('09:00', 1), p('09:05', 1), p('10:00', 1), p('10:05', 1)]), 'MLML')
  assert.equal(path([p('09:00', 1), p('09:05', 1, null), p('09:10', 1)], (x) => x.marketPct), 'MM')
})

it('always shows zero on clean ticks', () => {
  for (const values of [[0.3, 1.2], [-4.2, 0.5], [12.4], [-0.2], [0], [3.1, 3.4]]) {
    const t = pctTicks(values)
    assert.ok(t.includes(0) && t[0]! <= Math.min(0, ...values) && t.at(-1)! >= Math.max(0, ...values) && t.length >= 2 && t.length <= 7, `${values} → ${t}`)
  }
})

it('uses the trading session as the time axis and finds the nearest point', () => {
  const pts = [p('09:05', 1), p('09:10', 2)]
  assert.deepEqual(sessionRange('2026-12-22', pts).map(clock), ['09:00', '15:30'])
  assert.equal(nearestIndex(pts, at('12:00')), 1)
  assert.equal(nearestIndex([], 0), -1)
})

it('encodes group names with punctuation', async () => {
  let url = ''
  const client = createMarketClient('https://a/', async (u) => { url = u; return { ok: true, status: 200, json: async () => ({}) } })
  await client.history('sector:금융(은행·증권·보험)')
  assert.equal(new URL(url).searchParams.get('group'), 'sector:금융(은행·증권·보험)')
})
