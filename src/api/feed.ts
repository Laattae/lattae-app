import { getPortfolio, getSession } from '@/api/lattae'
import { getFeedRecorder } from '@/api/feed-events'
import { queueRecommendationRun } from '@/api/recommendation-events'
import { createRecommendationRun } from '@/feed/evaluation'
import { validateCatalog } from '@/feed/catalog'
import { recommend } from '@/feed/ranking'
import type { FeedCatalog, FeedVideo, RankedVideo } from '@/feed/types'
import type { RankingContext } from '@/feed/session'
import { fetchFeedVisibility } from '@/feed/visibility'
import { loadMixedCatalog } from '@/feed/youtube-catalog'

let pending: Promise<FeedCatalog> | undefined
function getNativeCatalog(): Promise<FeedCatalog> {
  pending ??= fetch(import.meta.env.VITE_FEED_CATALOG_URL || '/feed-media/catalog.json')
    .then(async (response) => {
      if (!response.ok) throw new Error('뉴스를 불러오지 못했습니다.')
      return validateCatalog(await response.json())
    }).catch((error: unknown) => { pending = undefined; throw error })
  return pending
}

export async function getFeedCatalog(): Promise<FeedCatalog> {
  const base = (import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/$/, '')
  return loadMixedCatalog(getNativeCatalog, async () => {
    if (!base) return { items: [] }
    const response = await fetch(`${base}/api/feed/youtube`, { signal: AbortSignal.timeout(10000) })
    if (!response.ok) throw new Error(`YouTube catalog ${response.status}`)
    return response.json()
  })
}

export async function getFeedContext() {
  const [original, portfolio, provider, hidden] = await Promise.all([getFeedCatalog(), getPortfolio().catch(() => null), getSession(),fetchFeedVisibility(import.meta.env.VITE_API_BASE_URL??'',url=>fetch(url))])
  const catalog={...original,items:original.items.filter(video=>!hidden.has(video.id))}
  const history = await getFeedRecorder(catalog.items, provider)
  return { catalog, preferences: portfolio ?? { holdings: [], keywords: [] }, history }
}

export function feedVideoUrl(video: FeedVideo): string | undefined {
  if (video.provider === 'youtube' || !video.mediaPath) return undefined
  const base = (import.meta.env.VITE_FEED_MEDIA_BASE_URL || '/feed-media').replace(/\/$/, '')
  return `${base}/${encodeURIComponent(video.mediaPath)}`
}

export function feedPosterUrl(video: FeedVideo): string | undefined {
  if (video.provider === 'youtube') return video.thumbnailUrl
  if (!video.posterPath) return undefined
  const base = (import.meta.env.VITE_FEED_POSTER_BASE_URL || '/feed-media').replace(/\/$/, '')
  return `${base}/${video.posterPath.split('/').map(encodeURIComponent).join('/')}`
}

export async function discoverFeed(query = '', existing?: Awaited<ReturnType<typeof getFeedContext>>) {
  return (await discoverFeedWithContext(query, existing)).rows
}

/** 검색 화면 순위와, 그 순위를 계산할 때 쓴 입력(이력 스냅샷). 이후 페이지의 추천 실행 기록도 같은 입력을 쓴다. */
export async function discoverFeedWithContext(query = '', existing?: Awaited<ReturnType<typeof getFeedContext>>): Promise<{ rows: RankedVideo[], ranking: RankingContext }> {
  const context = existing ?? await getFeedContext()
  const needle = query.normalize('NFKC').toLowerCase().replace(/\s/g, '')
  const items = context.catalog.items.filter((video) => {
    if (!needle) return true
    const companies = context.catalog.stocks.filter((stock) => video.stockCodes.includes(stock.code))
    return [video.title, video.summary, ...video.newsTags.map((tag) => tag.label), ...video.stockTags.map((tag) => tag.label),
      ...companies.flatMap((stock) => [stock.code, stock.name, ...stock.aliases])].some((text) => text.normalize('NFKC').toLowerCase().replace(/\s/g, '').includes(needle))
  })
  // Use full history even when a search narrows the candidates; otherwise reactions
  // to a different article about the same theme would disappear from the profile.
  const history = structuredClone(context.history.read())
  const ranked = recommend(context.catalog.items, context.catalog.stocks, context.preferences, history, { limit: context.catalog.items.length })
  const matches = new Set(items.map((video) => video.id))
  return { rows: ranked.filter((row) => matches.has(row.video.id)), ranking: { history, excludedArticleIds: [], recentFeedIds: [], rankingOffset: 0 } }
}

/**
 * 추천 결과를 평가용 실행(run)으로 기록하고 각 행에 recommendationId · position을 붙인다.
 * ranking에는 이 행들을 계산할 때 실제로 쓴 입력(이력 · 제외 기사 · 최근 2개 · offset · 고정 항목)을 넘긴다.
 */
export async function recordRecommendation(context: Awaited<ReturnType<typeof getFeedContext>>, rows: RankedVideo[], source: 'grid' | 'player', trigger: 'initial' | 'append' | 'search', query?: string, ranking?: RankingContext): Promise<RankedVideo[]> {
  if (!rows.length) return []
  const run = await createRecommendationRun({catalog:context.catalog,preferences:context.preferences,rows,source,trigger,sessionId:context.history.sessionId,query,...ranking})
  queueRecommendationRun(context.history.account, context.history.uid, run)
  return rows.map((row, position) => ({...row, recommendationId:run.eventId, position}))
}
