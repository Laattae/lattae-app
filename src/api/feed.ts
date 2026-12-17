import { getAuth } from 'firebase/auth'
import { getPortfolio, getSession } from '@/api/lattae'
import { firebaseApp, firebaseConfigured } from '@/lib/firebase'
import { validateCatalog } from '@/feed/catalog'
import { createHistory } from '@/feed/history'
import { recommend } from '@/feed/ranking'
import type { FeedCatalog, FeedVideo } from '@/feed/types'

let pending: Promise<FeedCatalog> | undefined
export function getFeedCatalog(): Promise<FeedCatalog> {
  pending ??= fetch(import.meta.env.VITE_FEED_CATALOG_URL || `${import.meta.env.BASE_URL}feed/catalog.json`)
    .then(async (response) => {
      if (!response.ok) throw new Error('뉴스를 불러오지 못했습니다.')
      return validateCatalog(await response.json())
    }).catch((error: unknown) => { pending = undefined; throw error })
  return pending
}

export async function getFeedContext() {
  const [catalog, portfolio, provider] = await Promise.all([getFeedCatalog(), getPortfolio(), getSession()])
  const uid = firebaseConfigured ? getAuth(firebaseApp()).currentUser?.uid : undefined
  let disk: Pick<Storage, 'getItem' | 'setItem'>
  try { disk = localStorage } catch { disk = { getItem: () => null, setItem: () => {} } }
  const history = createHistory(disk, uid ? `firebase:${uid}` : `local:${provider ?? 'guest'}`)
  return { catalog, preferences: portfolio ?? { holdings: [], keywords: [] }, history }
}

export function feedVideoUrl(video: FeedVideo): string {
  const base = (import.meta.env.VITE_FEED_MEDIA_BASE_URL || '/feed-media').replace(/\/$/, '')
  return `${base}/${encodeURIComponent(video.mediaPath)}`
}

export function feedPosterUrl(video: FeedVideo): string | undefined {
  if (!video.posterPath) return undefined
  const base = (import.meta.env.VITE_FEED_POSTER_BASE_URL || `${import.meta.env.BASE_URL}feed`).replace(/\/$/, '')
  return `${base}/${video.posterPath.split('/').map(encodeURIComponent).join('/')}`
}

export async function discoverFeed(query = '') {
  const context = await getFeedContext()
  const needle = query.normalize('NFKC').toLowerCase().replace(/\s/g, '')
  const items = context.catalog.items.filter((video) => {
    if (!needle) return true
    const companies = context.catalog.stocks.filter((stock) => video.stockCodes.includes(stock.code))
    return [video.title, video.summary, ...video.newsTags.map((tag) => tag.label), ...video.stockTags.map((tag) => tag.label),
      ...companies.flatMap((stock) => [stock.code, stock.name, ...stock.aliases])].some((text) => text.normalize('NFKC').toLowerCase().replace(/\s/g, '').includes(needle))
  })
  // Use full history even when a search narrows the candidates; otherwise reactions
  // to a different article about the same theme would disappear from the profile.
  const ranked = recommend(context.catalog.items, context.catalog.stocks, context.preferences, context.history.read(), { limit: context.catalog.items.length })
  const matches = new Set(items.map((video) => video.id))
  return ranked.filter((row) => matches.has(row.video.id))
}
