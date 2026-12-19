import { DEFAULT_ALERT_PCT, type AlertItem, type AlertTargets, type CatalogHit, type MoveView, type Portfolio, type Reel, type ReelEvent, type Stock, type Tile } from '../types.ts'
import { isLiveMoveId } from '../explain/live.ts'

export type AuthProvider = 'google'
export interface ExploreEntry { id: string; code: string; name: string; aliases: string[]; reelId: string; changePct: number; summary: string | null; reel: Reel }
export interface ExplorePage { items: Array<ExploreEntry & { kind: 'post' | 'reel' }>; page: number; pageSize: number; total: number }
interface Account { uid: string; displayName?: string | null; email?: string | null; photoURL?: string | null }
interface Dependencies {
  storage: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>
  currentUser: () => Promise<Account | null>
  googleAuthEnabled: boolean
  signInGoogle: () => Promise<unknown>
  signOutGoogle: () => Promise<void>
  serverEnabled: boolean
  fetchPortfolio: () => Promise<Portfolio | null>
  putPortfolio: (portfolio: Portfolio) => Promise<void>
  stocks: { enabled: boolean; search: (query: string) => Promise<Stock[]>; byCodes: (codes: string[]) => Promise<Stock[]> }
  fetchLiveMove: (id: string, weightOf: (code: string) => number | null) => Promise<MoveView | null>
}

/** Missing integrations return empty collections, never invented records. */
export function createApplicationApi(deps: Dependencies) {
  const draftKey = (uid?: string) => uid ? `lattae-portfolio:${encodeURIComponent(uid)}` : 'lattae-portfolio'
  function readDraft(key: string): Portfolio | null {
    const raw = deps.storage.getItem(key)
    if (!raw) return null
    try {
      const p = JSON.parse(raw) as Portfolio
      if (!Array.isArray(p.holdings) || !Array.isArray(p.keywords)) return null
      if (p.holdings.some(h => !h || typeof h.code !== 'string' || !Number.isFinite(h.weight))) return null
      return { holdings: p.holdings.map(h => ({ ...h, alertPct: h.alertPct ?? DEFAULT_ALERT_PCT })),
        keywords: p.keywords.filter(k => typeof k === 'string'), notificationsEnabled: p.notificationsEnabled === true }
    } catch { return null }
  }
  async function getPortfolio(): Promise<Portfolio | null> {
    const user = await deps.currentUser()
    if (user && deps.serverEnabled) return deps.fetchPortfolio()
    return readDraft(draftKey(user?.uid))
  }
  return {
    async getSession(): Promise<AuthProvider | null> { return deps.googleAuthEnabled && await deps.currentUser() ? 'google' : null },
    async getAccount() { const user = await deps.currentUser(); return user ? { name: user.displayName ?? null, email: user.email ?? null, photoUrl: user.photoURL ?? null } : null },
    async getLastProvider(): Promise<AuthProvider | null> { return deps.storage.getItem('lattae-last-login') === 'google' ? 'google' : null },
    async signIn(provider: string): Promise<void> {
      if (provider !== 'google' || !deps.googleAuthEnabled) throw new Error('지원하는 구글 로그인 설정이 필요합니다.')
      await deps.signInGoogle()
      if (!(await deps.currentUser())) throw new Error('로그인 상태를 확인하지 못했습니다.')
      deps.storage.setItem('lattae-last-login', 'google')
    },
    async signOut(): Promise<void> { deps.storage.removeItem('lattae-session'); await deps.signOutGoogle() },
    getPortfolio,
    async savePortfolio(portfolio: Portfolio): Promise<void> {
      const user = await deps.currentUser()
      if (user && deps.serverEnabled) { await deps.putPortfolio(portfolio); return }
      deps.storage.setItem(draftKey(user?.uid), JSON.stringify(portfolio))
    },
    listKeywords: () => ['반도체', '2차전지', '바이오', '플랫폼', '방산', '자동차'],
    async searchStocks(query: string): Promise<Stock[]> { return deps.stocks.enabled ? deps.stocks.search(query) : [] },
    async getStocks(codes: string[]): Promise<Stock[]> { return deps.stocks.enabled ? deps.stocks.byCodes(codes) : [] },
    async getAlertTargets(portfolio: Portfolio): Promise<AlertTargets> {
      return { codes: [...new Set(portfolio.holdings.map(h => h.code))].sort(),
        thresholds: Object.fromEntries(portfolio.holdings.map(h => [h.code, h.alertPct ?? DEFAULT_ALERT_PCT])) }
    },
    async getMoveDetail(id: string): Promise<MoveView | null> {
      if (!isLiveMoveId(id)) return null
      const portfolio = await getPortfolio()
      return deps.fetchLiveMove(id, code => portfolio?.holdings.find(h => h.code === code)?.weight ?? null)
    },
    // List/quote/legacy-card services do not exist yet. Real video feeds use feed.ts.
    async getMoves(_portfolio: Portfolio): Promise<MoveView[]> { return [] },
    async getAlerts(_portfolio: Portfolio): Promise<AlertItem[]> { return [] },
    async getWatchGrid(_portfolio: Portfolio): Promise<Tile[]> { return [] },
    async searchCatalog(_query: string): Promise<CatalogHit[]> { return [] },
    async getReels(_reelId?: string): Promise<Reel[]> { return [] },
    async listExplore(_query: string): Promise<ExploreEntry[]> { return [] },
    async listExplorePage(_query: string, page: number, pageSize = 12): Promise<ExplorePage> {
      return { items: [], page: Math.max(1, Math.floor(page)), pageSize: Math.max(1, Math.floor(pageSize)), total: 0 }
    },
    async postFeedback(_moveId: string, _vote: 'up' | 'down'): Promise<void> { throw new Error('설명 화면의 평가 기능을 사용해 주세요.') },
    async postReelEvent(_event: ReelEvent): Promise<void> { throw new Error('이전 카드 피드의 이벤트 저장은 지원하지 않습니다.') },
  }
}
