import { it } from 'node:test'
import assert from 'node:assert/strict'
import { createApplicationApi } from '../src/api/application.ts'
import type { Portfolio, MoveView } from '../src/types.ts'
import type { InboxAlert } from '../src/api/server.ts'

const portfolio: Portfolio = { holdings: [{ code: '005930', weight: 40, alertPct: 3 }], keywords: [], notificationsEnabled: true }
const id = (i: number) => `00000000-0000-0000-0000-${String(i).padStart(12, '0')}`
const alerts: InboxAlert[] = Array.from({ length: 10 }, (_, i) => ({ moveId: id(i), code: '005930', name: '삼성전자', direction: 'up', changePct: 5, thresholdPct: 3,
  alertedAt: '2026-12-20T08:00:00Z', tradingDate: '2026-12-20', scope: 'STOCK', causeStatus: 'CONFIRMED', causeSummary: '실제 응답', simulated: false }))
function setup() {
  let uid: string | null = 'alice', time = 0, stored = structuredClone(portfolio)
  const calls = { portfolio: 0, alerts: 0, moves: 0 }
  const deps: Parameters<typeof createApplicationApi>[0] = {
    storage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
    currentUser: async () => uid ? { uid } : null, googleAuthEnabled: true, serverEnabled: true,
    signInGoogle: async () => {}, signOutGoogle: async () => { uid = null },
    fetchPortfolio: async () => { calls.portfolio++; return structuredClone(stored) },
    putPortfolio: async value => { stored = structuredClone(value) },
    fetchAlerts: async () => { calls.alerts++; return structuredClone(alerts) },
    fetchLiveMove: async (moveId, weightOf) => { calls.moves++; return { id: moveId, code: '005930', weight: weightOf('005930') } as MoveView },
    stocks: { enabled: false, search: async () => [], byCodes: async () => [] },
  }
  return { deps, calls, setUser: (next: string | null) => { uid = next }, now: () => time, advance: (ms: number) => { time += ms } }
}

it('coalesces the former home loading flow from 33 reads to 12 for ten alerts', async () => {
  const { deps, calls } = setup(), api = createApplicationApi(deps)
  const p = (await api.getPortfolio())!
  const [items] = await Promise.all([api.getAlerts(p), api.getMoves(p)])
  await Promise.all(items.map(alert => api.getMoveDetail(alert.moveId)))
  assert.deepEqual(calls, { portfolio: 1, alerts: 1, moves: 10 })
})

it('shares concurrent portfolio requests and returns independent copies', async () => {
  const { deps, calls } = setup(), api = createApplicationApi(deps)
  const [a, b] = await Promise.all([api.getPortfolio(), api.getPortfolio()])
  a!.holdings[0]!.weight = 99
  assert.equal(b!.holdings[0]!.weight, 40)
  assert.equal((await api.getPortfolio())!.holdings[0]!.weight, 40)
  assert.equal(calls.portfolio, 1)
})

it('invalidates portfolio and weighted details after saving', async () => {
  const { deps, calls } = setup(), api = createApplicationApi(deps)
  assert.equal((await api.getMoveDetail(id(1)))!.weight, 40)
  await api.savePortfolio({ ...portfolio, holdings: [{ ...portfolio.holdings[0]!, weight: 70 }] })
  assert.equal((await api.getMoveDetail(id(1)))!.weight, 70)
  assert.deepEqual(calls, { portfolio: 2, alerts: 0, moves: 2 })
})

it('does not share cached data across accounts or reuse it after logout', async () => {
  const { deps, calls, setUser } = setup(), api = createApplicationApi(deps)
  await api.getPortfolio()
  setUser('bob'); await api.getPortfolio()
  setUser('alice'); await api.getPortfolio()
  await api.signOut(); setUser('alice'); await api.getPortfolio()
  assert.equal(calls.portfolio, 4)
})

it('rejects a response that arrives after the account changes', async () => {
  const { deps, setUser } = setup()
  let release!: (value: Portfolio) => void, started!: () => void
  const ready = new Promise<void>(resolve => { started = resolve })
  deps.fetchPortfolio = () => { started(); return new Promise(resolve => { release = resolve }) }
  const api = createApplicationApi(deps), pending = api.getPortfolio()
  await ready; setUser('bob'); release(portfolio)
  await assert.rejects(pending, /계정|account/i)
})

it('retries failed reads rather than caching an error as empty data', async () => {
  const { deps } = setup(); let calls = 0
  deps.fetchPortfolio = async () => { if (++calls === 1) throw new Error('unavailable'); return portfolio }
  const api = createApplicationApi(deps)
  await assert.rejects(api.getPortfolio(), /unavailable/)
  assert.deepEqual(await api.getPortfolio(), portfolio)
  await api.getPortfolio(); assert.equal(calls, 2)
})

it('expires inbox and detail reads after ten seconds and portfolios after thirty seconds', async () => {
  const fixture = setup(); fixture.deps.now = fixture.now
  const api = createApplicationApi(fixture.deps)
  await api.getHomeData(); await api.getHomeData()
  assert.deepEqual(fixture.calls, { portfolio: 1, alerts: 1, moves: 10 })
  fixture.advance(10_000); await api.getHomeData()
  assert.deepEqual(fixture.calls, { portfolio: 1, alerts: 2, moves: 20 })
  fixture.advance(20_000); await api.getHomeData()
  assert.deepEqual(fixture.calls, { portfolio: 2, alerts: 3, moves: 30 })
})

it('binds authenticated requests to the account whose cache is being read or saved', async () => {
  const { deps } = setup(); const owners: Array<string | undefined> = []
  deps.fetchPortfolio = async uid => { owners.push(uid); return portfolio }
  deps.fetchAlerts = async uid => { owners.push(uid); return [] }
  deps.putPortfolio = async (_portfolio, uid) => { owners.push(uid) }
  const api = createApplicationApi(deps)
  await api.getHomeData(); await api.savePortfolio(portfolio)
  assert.deepEqual(owners, ['alice', 'alice', 'alice'])
})

it('clears a rejected account response so it cannot be reused after switching back', async () => {
  const fixture = setup(); let release!: (value: Portfolio) => void, started!: () => void, calls = 0
  const ready = new Promise<void>(resolve => { started = resolve })
  fixture.deps.fetchPortfolio = () => {
    if (++calls > 1) return Promise.resolve(portfolio)
    started(); return new Promise(resolve => { release = resolve })
  }
  const api = createApplicationApi(fixture.deps), first = api.getPortfolio()
  await ready; fixture.setUser('bob'); release({ ...portfolio, keywords: ['wrong-account'] })
  await assert.rejects(first, /계정/)
  fixture.setUser('alice'); assert.deepEqual(await api.getPortfolio(), portfolio)
  assert.equal(calls, 2)
})

it('invalidates the former session after an observed anonymous transition', async () => {
  const fixture = setup(), api = createApplicationApi(fixture.deps)
  await api.getPortfolio()
  fixture.setUser(null)
  assert.equal(await api.getSession(), null)
  assert.equal(await api.getPortfolio(), null)
  fixture.setUser('alice'); await api.getPortfolio()
  assert.equal(fixture.calls.portfolio, 2)
})

it('invalidates pending weighted details when a local draft is saved', async () => {
  const fixture = setup(), values = new Map([['lattae-portfolio:alice', JSON.stringify(portfolio)]])
  fixture.deps.serverEnabled = false
  fixture.deps.storage = { getItem: key => values.get(key) ?? null, setItem: (key, value) => { values.set(key, value) }, removeItem: key => { values.delete(key) } }
  let release!: () => void, started!: () => void
  const ready = new Promise<void>(resolve => { started = resolve })
  fixture.deps.fetchLiveMove = (moveId, weightOf) => {
    const result = { id: moveId, code: '005930', weight: weightOf('005930') } as MoveView
    started(); return new Promise(resolve => { release = () => resolve(result) })
  }
  const api = createApplicationApi(fixture.deps), pending = api.getMoveDetail(id(1))
  await ready
  await api.savePortfolio({ ...portfolio, holdings: [{ ...portfolio.holdings[0]!, weight: 70 }] })
  release()
  await assert.rejects(pending, /변경|account/i)
  assert.equal((await api.getPortfolio())!.holdings[0]!.weight, 70)
})
