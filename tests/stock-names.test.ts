import { it } from 'node:test'
import assert from 'node:assert/strict'
import { createApplicationApi, toAlertItem } from '../src/api/application.ts'
import { toMoveView, type AlertMove } from '../src/explain/live.ts'
import { toStock } from '../src/api/stocks.ts'
import type { MoveView, Stock } from '../src/types.ts'
import type { InboxAlert } from '../src/api/server.ts'

const id = '00000000-0000-0000-0000-000000000001'
const portfolio = { holdings: [{ code: '005930', weight: 40, alertPct: 3 }], keywords: [], notificationsEnabled: true }
const alert: InboxAlert = { moveId: id, code: '005930', name: '005930', direction: 'up', changePct: 7, thresholdPct: 3,
  alertedAt: '2026-12-21T01:00:00Z', tradingDate: '2026-12-21', scope: 'STOCK', causeStatus: 'UNCONFIRMED', causeSummary: '', simulated: false }
const move: MoveView = { id, code: '005930', name: '005930', weight: 40, related: [], sources: [], details: [],
  causeType: 'unknown', scope: 'stock', summary: null, close: null, changePct: 7, relatedCodes: [], asOfLabel: '', reelId: '', vote: null }
const samsung: Stock = { code: '005930', name: '삼성전자', aliases: [], keywords: [], sector: 'KOSPI', alertMonitored: true }
function setup() {
  let uid = 'alice'
  const asked: string[][] = []
  const deps: Parameters<typeof createApplicationApi>[0] = {
    storage: { getItem: () => null, setItem: () => {}, removeItem: () => {} }, currentUser: async () => ({ uid }),
    googleAuthEnabled: true, signInGoogle: async () => {}, signOutGoogle: async () => {}, serverEnabled: true,
    fetchPortfolio: async () => portfolio, putPortfolio: async () => {}, fetchAlerts: async () => [alert, { ...alert, moveId: id + '2' }],
    fetchLiveMove: async () => move,
    stocks: { enabled: true, search: async () => [], byCodes: async codes => { asked.push(codes); return [samsung] } },
  }
  return { deps, asked, setUser: (next: string) => { uid = next } }
}

it('resolves legacy numeric inbox and detail names in one cached batch without changing IDs', async () => {
  const { deps, asked } = setup(), api = createApplicationApi(deps)
  const home = await api.getHomeData()
  assert.equal(home.alerts[0]!.name, '삼성전자')
  assert.match(home.alerts[0]!.text, /^삼성전자 급등/)
  assert.equal(home.moves[0]!.name, '삼성전자')
  assert.equal(home.moves[0]!.code, '005930')
  assert.equal(home.moves[0]!.id, id)
  assert.deepEqual(asked, [['005930']])
  assert.equal((await api.getMoveDetail(id))!.name, '삼성전자')
  assert.equal((await api.getAlerts(portfolio))[0]!.name, '삼성전자')
  assert.deepEqual(asked, [['005930']])
})

it('keeps alerts available with an explicit unknown name when lookup fails or misses a code', async () => {
  for (const lookup of [async () => [], async () => { throw new Error('stock service unavailable') }]) {
    const { deps } = setup()
    deps.stocks.byCodes = lookup
    const api = createApplicationApi(deps)
    assert.equal((await api.getHomeData()).moves[0]!.name, '종목명 미확인')
    assert.equal((await api.getAlerts(portfolio))[0]!.code, '005930')
  }
})

it('does not fetch names again for already named alerts or valid synthetic names', async () => {
  const { deps, asked } = setup()
  deps.fetchAlerts = async () => [{ ...alert, code: 'LATTEST', name: '지연 테스트 종목' }]
  deps.fetchLiveMove = async () => ({ ...move, code: 'LATTEST', name: '지연 테스트 종목' })
  const home = await createApplicationApi(deps).getHomeData()
  assert.equal(home.moves[0]!.name, '지연 테스트 종목')
  assert.deepEqual(asked, [])
})

it('reuses a known inbox name for its numeric detail without another name request', async () => {
  const { deps, asked } = setup()
  deps.fetchAlerts = async () => [{ ...alert, name: '삼성전자' }]
  const home = await createApplicationApi(deps).getHomeData()
  assert.equal(home.moves[0]!.name, '삼성전자')
  assert.deepEqual(asked, [])
})

it('never returns another account’s details after waiting for a stock-name lookup', async () => {
  const { deps, setUser } = setup()
  let release!: (value: Stock[]) => void, started!: () => void
  const ready = new Promise<void>(resolve => { started = resolve })
  deps.stocks.byCodes = () => { started(); return new Promise(resolve => { release = resolve }) }
  const pending = createApplicationApi(deps).getMoveDetail(id)
  await ready
  setUser('bob'); release([samsung])
  await assert.rejects(pending, /계정|변경/)
})

it('display boundaries never promote missing names or numeric codes into names; 3S remains valid', () => {
  for (const name of ['005930', '999999', '', '  ']) {
    assert.equal(toAlertItem({ ...alert, name }).name, '종목명 미확인')
    const raw = { ...alert, name, evidence: [], causeDetails: [], causeType: 'UNKNOWN', price: null, explainVersion: 1, generator: '', explanationRunId: null } as AlertMove
    assert.equal(toMoveView(raw, null).name, '종목명 미확인')
    assert.equal(toStock({ code: '005930', name, market: '', index: null, alertMonitored: true, aliases: [], businessTags: 0 }).name, '종목명 미확인')
  }
  assert.equal(toAlertItem({ ...alert, code: '060310', name: '3S' }).name, '3S')
})
