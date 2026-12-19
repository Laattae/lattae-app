import { DEFAULT_ALERT_PCT, type AlertItem, type AlertTargets, type CatalogHit, type MoveView, type Portfolio, type Reel, type ReelCard, type ReelEvent, type Stock, type Tile } from '@/types'
import { fetchAffinity, fetchPortfolio, putPortfolio, sendReelEvent, serverEnabled } from '@/api/server'
import { currentGoogleUser, googleAuthEnabled, signInWithGoogle, signOutGoogle } from '@/lib/auth'
import { stockClient } from '@/api/stocks'
import { fetchLiveMove } from '@/api/alert'
import { extraExplore, extraReels } from './explore'
import { alerts, KEYWORDS, moves, quotes, reels, stocks } from './fixtures'

export interface ExploreEntry {
  id: string
  code: string
  name: string
  aliases: string[]
  reelId: string
  changePct: number
  summary: string | null
  reel: Reel
}

const STORAGE_KEY = 'lattae-portfolio'
const SESSION_KEY = 'lattae-session'
const LAST_LOGIN_KEY = 'lattae-last-login'

export type AuthProvider = 'kakao' | 'google' | 'apple'

function providerOf(raw: string | null): AuthProvider | null {
  if (raw === 'kakao' || raw === 'google' || raw === 'apple') return raw
  return null
}

function rememberLogin(provider: AuthProvider) {
  localStorage.setItem(LAST_LOGIN_KEY, provider)
}

export async function getSession(): Promise<AuthProvider | null> {
  // 구글은 Firebase 로그인 상태가 기준이다(리다이렉트 로그인 복귀도 여기서 잡힌다).
  if (googleAuthEnabled && (await currentGoogleUser())) {
    localStorage.setItem(SESSION_KEY, 'google')
    rememberLogin('google')
    return 'google'
  }
  let provider = providerOf(localStorage.getItem(SESSION_KEY))
  if (provider === 'google' && googleAuthEnabled) {
    localStorage.removeItem(SESSION_KEY)
    provider = null
  }
  if (provider) rememberLogin(provider)
  return provider
}

export async function getAccount(): Promise<{ name: string | null; email: string | null; photoUrl: string | null } | null> {
  const user = await currentGoogleUser()
  return user ? { name: user.displayName, email: user.email, photoUrl: user.photoURL } : null
}

export async function getLastProvider(): Promise<AuthProvider | null> {
  return providerOf(localStorage.getItem(LAST_LOGIN_KEY))
}

/** 구글은 실제 Firebase 로그인, 카카오·애플은 아직 목이다. 취소하면 SignInCancelled를 던진다. */
export async function signIn(provider: AuthProvider): Promise<void> {
  if (provider === 'google' && googleAuthEnabled) await signInWithGoogle()
  localStorage.setItem(SESSION_KEY, provider)
  rememberLogin(provider)
}

export async function signOut(): Promise<void> {
  cached = null
  affinityCache = null
  localStorage.removeItem(SESSION_KEY)
  await signOutGoogle()
}
const votes = new Map<string, 'up' | 'down'>()
const reelLog: ReelEvent[] = []

function stockByCode(code: string): Stock | undefined {
  return stocks.find((stock) => stock.code === code)
}

function quoteByCode(code: string) {
  return quotes.find((quote) => quote.code === code)
}

function moveByCode(code: string) {
  return moves.find((move) => move.code === code)
}

function relevantCodes(portfolio: Portfolio): Set<string> {
  const codes = new Set(portfolio.holdings.map((holding) => holding.code))
  for (const stock of stocks) {
    if (stock.keywords.some((keyword) => portfolio.keywords.includes(keyword))) {
      codes.add(stock.code)
    }
  }
  return codes
}

function weightOf(portfolio: Portfolio, code: string): number | null {
  return portfolio.holdings.find((holding) => holding.code === code)?.weight ?? null
}

function toView(moveId: string, portfolio: Portfolio): MoveView | null {
  const move = moves.find((item) => item.id === moveId)
  const stock = move ? stockByCode(move.code) : undefined
  if (move && stock) {
    return {
      ...move,
      name: stock.name,
      weight: weightOf(portfolio, move.code),
      vote: votes.get(move.id) ?? null,
      related: move.relatedCodes.flatMap((code) => {
        const relatedStock = stockByCode(code)
        const quote = quoteByCode(code)
        if (!relatedStock || !quote) return []
        return [
          {
            code,
            name: relatedStock.name,
            changePct: quote.changePct,
            moveId: moveByCode(code)?.id ?? null,
          },
        ]
      }),
    }
  }
  const extra = extraExplore.find((item) => item.move.id === moveId)
  if (!extra) return null
  return {
    ...extra.move,
    name: extra.name,
    weight: weightOf(portfolio, extra.move.code),
    vote: votes.get(extra.move.id) ?? null,
    related: [],
  }
}

export function listKeywords(): string[] {
  return [...KEYWORDS]
}

function toHit(stock: Stock): CatalogHit | null {
  const quote = quoteByCode(stock.code)
  if (!quote) return null
  return {
    code: stock.code,
    name: stock.name,
    changePct: quote.changePct,
    close: quote.close,
    moveId: moveByCode(stock.code)?.id ?? null,
  }
}

export async function searchCatalog(query: string): Promise<CatalogHit[]> {
  const list = query.trim() ? await searchStocks(query) : stocks
  return list.flatMap((stock) => {
    const hit = toHit(stock)
    return hit ? [hit] : []
  })
}

/** 종목 검색. API 주소가 있으면 종목 마스터(388종목), 없으면 목 종목에서 찾는다. */
export async function searchStocks(query: string): Promise<Stock[]> {
  if (stockClient.enabled) return stockClient.search(query)
  const needle = query.trim().toLowerCase().replace(/\s/g, '')
  if (!needle) return []
  return stocks.filter((stock) =>
    [stock.name, stock.code, stock.sector, ...stock.aliases].some((value) =>
      value.toLowerCase().replace(/\s/g, '').includes(needle),
    ),
  )
}

/** 코드로 종목 정보(이름). 포트폴리오에 저장된 종목을 다시 보여 줄 때 쓴다. */
export async function getStocks(codes: string[]): Promise<Stock[]> {
  if (stockClient.enabled) return stockClient.byCodes(codes)
  return codes.flatMap((code) => {
    const stock = stockByCode(code)
    return stock ? [stock] : []
  })
}

/** 예전에 저장한 포트폴리오에는 alertPct가 없다. 없으면 기본값으로 채운다. */
function withDefaults(portfolio: Portfolio): Portfolio {
  return {
    ...portfolio,
    holdings: portfolio.holdings.map((holding) => ({ ...holding, alertPct: holding.alertPct ?? DEFAULT_ALERT_PCT })),
  }
}

function localPortfolio(): Portfolio | null {
  const raw = localStorage.getItem(STORAGE_KEY)
  if (!raw) return null
  try {
    const parsed = JSON.parse(raw) as Portfolio
    if (!Array.isArray(parsed.holdings)) return null
    return withDefaults(parsed)
  } catch {
    return null
  }
}

/** 구글로 로그인했고 API 주소가 있으면 서버(DB)에, 아니면 이 기기에 저장한다. */
async function usesServer(): Promise<boolean> {
  return serverEnabled && (await currentGoogleUser()) !== null
}

// 라우터가 화면을 옮길 때마다 읽으므로 서버 응답을 기억해 둔다. 저장·로그아웃 때 비운다.
let cached: { uid: string; portfolio: Portfolio | null } | null = null

export async function getPortfolio(): Promise<Portfolio | null> {
  if (!(await usesServer())) return localPortfolio()
  const uid = (await currentGoogleUser())!.uid
  if (cached?.uid === uid) return cached.portfolio
  let portfolio = await fetchPortfolio()
  const local = localPortfolio()
  if (!portfolio && local) {
    // 로그인 전에 이 기기에 만든 포트폴리오를 처음 한 번 계정으로 옮긴다.
    await putPortfolio(local)
    localStorage.removeItem(STORAGE_KEY)
    portfolio = local
  }
  cached = { uid, portfolio: portfolio && withDefaults(portfolio) }
  return cached.portfolio
}

export async function savePortfolio(portfolio: Portfolio): Promise<void> {
  if (!(await usesServer())) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(portfolio))
    return
  }
  await putPortfolio(portfolio)
  cached = { uid: (await currentGoogleUser())!.uid, portfolio }
}

/** 급등락 알림을 받을 종목(보유 종목과 관심 키워드 종목)과 종목별 기준. 키워드 종목은 기본 기준이다. */
export async function getAlertTargets(portfolio: Portfolio): Promise<AlertTargets> {
  const thresholds: Record<string, number> = {}
  for (const holding of portfolio.holdings) thresholds[holding.code] = holding.alertPct ?? DEFAULT_ALERT_PCT
  return { codes: [...relevantCodes(portfolio)].sort(), thresholds }
}

export const demoPortfolio: Portfolio = {
  holdings: [
    { code: '005930', weight: 25, alertPct: DEFAULT_ALERT_PCT },
    { code: '000660', weight: 15, alertPct: DEFAULT_ALERT_PCT },
    { code: '035420', weight: 10, alertPct: DEFAULT_ALERT_PCT },
    { code: '035720', weight: 10, alertPct: DEFAULT_ALERT_PCT },
    { code: '012450', weight: 10, alertPct: DEFAULT_ALERT_PCT },
    { code: '005380', weight: 10, alertPct: DEFAULT_ALERT_PCT },
    { code: '373220', weight: 10, alertPct: DEFAULT_ALERT_PCT },
    { code: '068270', weight: 10, alertPct: DEFAULT_ALERT_PCT },
  ],
  keywords: ['반도체', '방산', '플랫폼', '바이오'],
  notificationsEnabled: false,
}

export async function getMoves(portfolio: Portfolio): Promise<MoveView[]> {
  const codes = relevantCodes(portfolio)
  return moves
    .filter((move) => codes.has(move.code))
    .flatMap((move) => {
      const view = toView(move.id, portfolio)
      return view ? [view] : []
    })
    .sort((a, b) => Math.abs(b.changePct) - Math.abs(a.changePct))
}

/** 알림 링크의 moveId(UUID)는 lattae-alert의 실제 설명을, 그 밖의 id는 예시(목) 데이터를 보여 준다. */
export async function getMoveDetail(id: string): Promise<MoveView | null> {
  const portfolio = await getPortfolio()
  const live = await fetchLiveMove(id, (code) => (portfolio ? weightOf(portfolio, code) : null))
  if (live !== undefined) return live
  const view = toView(id, portfolio ?? { holdings: [], keywords: [], notificationsEnabled: false })
  return view && { ...view, provenance: 'mock' }
}

export async function getWatchGrid(portfolio: Portfolio): Promise<Tile[]> {
  const codes = relevantCodes(portfolio)
  const sharp = new Set(moves.map((move) => move.code))
  return [...codes]
    .filter((code) => !sharp.has(code))
    .flatMap((code) => {
      const stock = stockByCode(code)
      const quote = quoteByCode(code)
      if (!stock || !quote) return []
      const weight = weightOf(portfolio, code)
      return [
        {
          code,
          name: stock.name,
          changePct: quote.changePct,
          close: quote.close,
          weight,
          interest: weight === null,
        },
      ]
    })
    .sort((a, b) => a.name.localeCompare(b.name, 'ko'))
}

function copyReel(reel: Reel): Reel {
  return { ...reel, cards: reel.cards.map((card) => ({ ...card })) }
}

export interface ExplorePage {
  items: Array<ExploreEntry & { kind: 'post' | 'reel' }>
  page: number
  pageSize: number
  total: number
}

export async function listExplore(query: string): Promise<ExploreEntry[]> {
  const portfolio = await getPortfolio()
  const primary = portfolio ? await getMoves(portfolio) : []
  const stockAliases = new Map(stocks.map((stock) => [stock.code, stock.aliases]))
  const head: ExploreEntry[] = primary.flatMap((move) => {
    const reel = reels.find((item) => item.id === move.reelId)
    if (!reel) return []
    return [
      {
        id: move.id,
        code: move.code,
        name: move.name,
        aliases: stockAliases.get(move.code) ?? [],
        reelId: move.reelId,
        changePct: move.changePct,
        summary: move.summary,
        reel: copyReel(reel),
      },
    ]
  })
  const tail: ExploreEntry[] = extraExplore.map((item) => ({
    id: item.move.id,
    code: item.move.code,
    name: item.name,
    aliases: item.aliases,
    reelId: item.reel.id,
    changePct: item.move.changePct,
    summary: item.move.summary,
    reel: copyReel(item.reel),
  }))
  // 내 급변(head)은 그대로 앞에 두고, 나머지는 피드 반응으로 계산한 선호 점수가 높은 종목부터 보인다.
  const affinity = await affinityScores()
  tail.sort((a, b) => (affinity[b.code] ?? 0) - (affinity[a.code] ?? 0))
  const needle = query.trim().toLowerCase().replace(/\s/g, '')
  const rows = [...head, ...tail]
  if (!needle) return rows
  return rows.filter((row) =>
    [row.name, row.code, ...row.aliases].some((value) => value.toLowerCase().replace(/\s/g, '').includes(needle)),
  )
}

export async function listExplorePage(query: string, page: number, pageSize = 12): Promise<ExplorePage> {
  const tiles = (await listExplore(query)).flatMap((row) => [
    { ...row, kind: 'post' as const },
    { ...row, kind: 'reel' as const },
  ])
  const size = Math.max(1, Math.floor(pageSize))
  const current = Math.max(1, Math.floor(page))
  const start = (current - 1) * size
  return {
    items: tiles.slice(start, start + size),
    page: current,
    pageSize: size,
    total: tiles.length,
  }
}

export async function getReels(reelId?: string): Promise<Reel[]> {
  const index = reelId ? reels.findIndex((reel) => reel.id === reelId) : 0
  const start = index < 0 ? 0 : index
  return [...reels.slice(start), ...reels.slice(0, start)].map((reel) => ({
    ...reel,
    cards: reel.cards.map((card) => ({ ...card })),
  }))
}

export async function postFeedback(moveId: string, vote: 'up' | 'down'): Promise<void> {
  votes.set(moveId, vote)
}

/** 서버 점수는 하루 한 번 바뀌므로 화면을 옮길 때마다 다시 받지 않는다. 실패하면 점수 없이 보여 준다. */
let affinityCache: Promise<Record<string, number>> | null = null
function affinityScores(): Promise<Record<string, number>> {
  affinityCache ??= usesServer()
    .then((server) => (server ? fetchAffinity() : {}))
    .catch((error) => {
      console.warn('[feed] affinity unavailable', error)
      affinityCache = null
      return {}
    })
  return affinityCache
}

function codeOfCard(cardId: string): string | null {
  const reel = [...reels, ...extraReels].find((item) => item.cards.some((card) => card.id === cardId))
  if (!reel) return null
  return moves.find((move) => move.id === reel.moveId)?.code
    ?? extraExplore.find((item) => item.move.id === reel.moveId)?.move.code
    ?? null
}

export async function postReelEvent(event: ReelEvent): Promise<void> {
  reelLog.push(event)
  const code = codeOfCard(event.cardId)
  if (event.type !== 'view' && code && (await usesServer())) {
    // 기록은 피드 동작을 막지 않는다. 실패하면 이 반응만 점수에 빠진다.
    void sendReelEvent({
      eventId: crypto.randomUUID(),
      cardId: event.cardId,
      code,
      type: event.type,
      on: event.type === 'skip' ? true : event.on,
    }).catch((error) => console.warn('[feed] reel event not saved', error))
  }
  const card = findCard(event.cardId)
  if (!card) return
  if (event.type === 'like') card.liked = event.on
  if (event.type === 'save') card.saved = event.on
}

/** 내 종목(보유 종목과 관심 키워드 종목)의 알림만. 다른 사람 종목의 알림은 보이지 않는다. */
export async function getAlerts(portfolio: Portfolio): Promise<AlertItem[]> {
  const codes = relevantCodes(portfolio)
  return alerts.filter((alert) => codes.has(alert.code)).sort((a, b) => {
    const aTime = a.updatedAt ?? a.receivedAt
    const bTime = b.updatedAt ?? b.receivedAt
    return bTime.localeCompare(aTime)
  })
}

function findCard(cardId: string): ReelCard | undefined {
  for (const reel of [...reels, ...extraReels]) {
    const card = reel.cards.find((item) => item.id === cardId)
    if (card) return card
  }
  return undefined
}
