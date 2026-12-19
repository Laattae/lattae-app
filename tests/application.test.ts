import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { createApplicationApi } from '../src/api/application.ts'
import { createLiveMoveClient } from '../src/explain/live-client.ts'

function dependencies() {
  const values = new Map<string, string>([['lattae-session', 'kakao']])
  return { storage: { getItem: (key: string) => values.get(key) ?? null, setItem: (key: string, value: string) => { values.set(key, value) }, removeItem: (key: string) => { values.delete(key) } },
    currentUser: async () => null, googleAuthEnabled: false, signInGoogle: async () => {}, signOutGoogle: async () => {},
    serverEnabled: false, fetchPortfolio: async () => null, putPortfolio: async () => {},
    stocks: { enabled: false, search: async () => { throw new Error('must not fetch unconfigured stock API') }, byCodes: async () => [] },
    fetchLiveMove: async () => null,
    fetchAlerts: async (): Promise<never[]> => { throw new Error('must not fetch alerts without login and server') } }
}

describe('production data boundary', () => {
  it('starts empty without production services and ignores old pretend login sessions', async () => {
    const api = createApplicationApi(dependencies())
    const portfolio = { holdings: [], keywords: [], notificationsEnabled: false }
    assert.equal(await api.getSession(), null)
    await assert.rejects(api.signIn('kakao'), /지원|설정/)
    await assert.rejects(api.signIn('google'), /지원|설정/)
    assert.deepEqual(await api.getMoves(portfolio), [])
    assert.deepEqual(await api.getAlerts(portfolio), [])
    assert.deepEqual(await api.getWatchGrid(portfolio), [])
    assert.deepEqual(await api.searchStocks('삼성'), [])
    assert.deepEqual(await api.searchCatalog('삼성'), [])
    assert.deepEqual(await api.getReels(), [])
    assert.deepEqual(await api.listExplore(''), [])
    assert.equal(await api.getPortfolio(), null)
  })
  it('uses real stock responses and propagates fetch errors', async () => {
    const deps = dependencies(), stock = { code: 'real', name: '실제 응답', aliases: [], keywords: [], sector: '' }
    const api = createApplicationApi({ ...deps, stocks: { enabled: true, search: async () => [stock], byCodes: async () => [stock] } })
    assert.deepEqual(await api.searchStocks('실제'), [stock])
    await assert.rejects(createApplicationApi({ ...deps, stocks: { ...deps.stocks, enabled: true,
      search: async () => { throw new Error('network unavailable') } } }).searchStocks('실제'), /network unavailable/)
  })
  it('preserves user-entered local drafts without inserting example holdings', async () => {
    const api = createApplicationApi(dependencies()), portfolio = { holdings: [{ code: '005930', weight: 25, alertPct: 7 }], keywords: ['반도체'], notificationsEnabled: false }
    await api.savePortfolio(portfolio)
    assert.deepEqual(await api.getPortfolio(), portfolio)
  })
  it('never fetches made-up move identifiers, distinguishes missing records from service errors', async () => {
    let calls = 0
    const client = createLiveMoveClient('https://alerts.example', async () => { calls++; return { status: 404, ok: false, json: async () => null } })
    assert.equal(await client('sample-move', () => null), null)
    assert.equal(calls, 0)
    const id = '12345678-1234-1234-1234-123456789abc'
    assert.equal(await client(id, () => null), null)
    assert.equal(calls, 1)
    await assert.rejects(createLiveMoveClient('https://alerts.example', async () => ({ status: 503, ok: false, json: async () => null }))(id, () => null), /503/)
  })
  it('excludes explicitly simulated server records instead of labeling them live', async () => {
    for (const marker of [{ source: 'SIM' }, { source: 'sim' }, { source: 'mock' }, { provenance: 'mock' }, { simulated: true }]) {
      const client = createLiveMoveClient('https://alerts.example', async () => ({ status: 200, ok: true, json: async () => marker }))
      assert.equal(await client('12345678-1234-1234-1234-123456789abc', () => null), null)
    }
  })
})

describe('alert inbox', () => {
  const alert = (moveId: string, over: Record<string, unknown> = {}) => ({ moveId, code: '000660', name: 'SK하이닉스',
    direction: 'up' as const, changePct: 9, thresholdPct: 3, alertedAt: '2026-12-19T08:33:34+00:00', tradingDate: '2026-12-19',
    scope: 'STOCK', causeStatus: 'CONFIRMED', causeSummary: '요약', simulated: false, ...over })
  const portfolio = { holdings: [{ code: '000660', weight: 40, alertPct: 3 }, { code: '005380', weight: 60, alertPct: 3 }], keywords: [], notificationsEnabled: true }
  const signedIn = (fetchAlerts: () => Promise<ReturnType<typeof alert>[]>, fetchLiveMove = async () => null) =>
    createApplicationApi({ ...dependencies(), currentUser: async () => ({ uid: 'u1' }), serverEnabled: true, fetchAlerts, fetchLiveMove })

  it('maps server alerts like the push title and marks simulated moves', async () => {
    const api = signedIn(async () => [alert('m1'), alert('m2', { code: '005380', name: '현대차', direction: 'down', changePct: -7,
      causeStatus: 'UNCONFIRMED', simulated: true, alertedAt: '2026-12-19T11:00:00+00:00' })])
    const items = await api.getAlerts(portfolio)
    assert.deepEqual(items.map(i => i.text), ['SK하이닉스 급등 (+9.0%)', '[모의] 현대차 급락 (-7.0%)'])
    assert.deepEqual(items.map(i => i.status), ['confirmed', 'unknown'])
    assert.equal(items[0].receivedAt, '2026-12-19T08:33:34+00:00')
    assert.equal(items[0].moveId, 'm1')
  })

  it('moves are the inbox details, fetched once per move with my weight', async () => {
    const asked: Array<[string, number | null]> = []
    const api = signedIn(async () => [alert('m1'), alert('m1'), alert('m2', { code: '005380' })],
      async (id: string, weightOf: (code: string) => number | null) => {
        asked.push([id, weightOf(id === 'm1' ? '000660' : '005380')])
        return id === 'm2' ? null : ({ id } as never)
      })
    const moves = await api.getMoves(portfolio)
    assert.deepEqual(asked, [['m1', 40], ['m2', 60]])
    assert.equal(moves.length, 1)
  })

  it('propagates inbox errors so the home screen can offer a retry', async () => {
    const api = signedIn(async () => { throw new Error('fetchAlerts 502') })
    await assert.rejects(api.getAlerts(portfolio), /502/)
  })
})
