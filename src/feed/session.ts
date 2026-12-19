import { recommend } from './ranking.ts'
import type { FeedCatalog, FeedHistory, FeedPreferences, FeedVideo, RankedVideo } from './types.ts'

/** 한 번의 추천 계산에 실제로 들어간 입력(평가 데이터가 같은 결정을 재현할 수 있게 계산 직전에 잡는다). */
export interface RankingContext {
  history: FeedHistory
  excludedArticleIds: string[]
  recentFeedIds: string[]
  rankingOffset: number
  pinnedFeedId?: string
}

export function createFeedSession(catalog: FeedCatalog, preferences: FeedPreferences, history: () => FeedHistory, firstId?: string) {
  const emitted = new Set<string>()
  let recent: FeedVideo[] = [], count = 0
  const preferred = catalog.items.find((video) => video.id === firstId)
  function nextWithContext(limit = 8): { rows: RankedVideo[], context: RankingContext } {
    // 이력은 한 번만 읽어 계산과 기록에 같은 값을 쓴다(계산 뒤 노출 기록이 캐시를 바꾸기 때문).
    const scoringHistory = structuredClone(history())
    const pinned = count === 0 && preferred ? preferred : undefined
    const context: RankingContext = {
      history: scoringHistory,
      excludedArticleIds: [...emitted, ...(pinned ? [pinned.articleId] : [])],
      recentFeedIds: [...recent, ...(pinned ? [pinned] : [])].slice(-2).map((video) => video.id),
      rankingOffset: count + (pinned ? 1 : 0),
      ...(pinned ? { pinnedFeedId: pinned.id } : {}),
    }
    if (limit <= 0) return { rows: [], context }
    const first: RankedVideo[] = pinned ? [{ video: pinned, score: 0, reasons: ['선택한 뉴스'], exploration: false }] : []
    if (first[0]) { emitted.add(first[0].video.articleId); recent.push(first[0].video) }
    const ranked = recommend(catalog.items, catalog.stocks, preferences, scoringHistory, { exclude: emitted, limit: limit - first.length, offset: count + first.length, recent })
    const result = [...first, ...ranked]
    for (const row of result) emitted.add(row.video.articleId)
    recent = [...recent, ...ranked.map((row) => row.video)].slice(-2)
    count += result.length
    return { rows: result, context }
  }
  return {
    nextWithContext,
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
