import { recommend } from './ranking.ts'
import type { FeedCatalog, FeedHistory, FeedPreferences, FeedVideo, RankedVideo } from './types.ts'

export function createFeedSession(catalog: FeedCatalog, preferences: FeedPreferences, history: () => FeedHistory, firstId?: string) {
  const emitted = new Set<string>()
  let recent: FeedVideo[] = [], count = 0
  const preferred = catalog.items.find((video) => video.id === firstId)
  return {
    next(limit = 8): RankedVideo[] {
      if (limit <= 0) return []
      const first: RankedVideo[] = count === 0 && preferred ? [{ video: preferred, score: 0, reasons: ['선택한 뉴스'], exploration: false }] : []
      if (first[0]) { emitted.add(first[0].video.articleId); recent.push(first[0].video) }
      const ranked = recommend(catalog.items, catalog.stocks, preferences, history(), { exclude: emitted, limit: limit - first.length, offset: count + first.length, recent })
      const result = [...first, ...ranked]
      for (const row of result) emitted.add(row.video.articleId)
      recent = [...recent, ...ranked.map((row) => row.video)].slice(-2)
      count += result.length
      return result
    },
    get exhausted() { return emitted.size >= new Set(catalog.items.map((video) => video.articleId)).size },
  }
}
