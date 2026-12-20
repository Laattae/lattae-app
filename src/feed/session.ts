import { recommend } from './ranking.ts'
import { deviceRanker, type Ranker } from './ranker.ts'
import type { FeedCatalog, FeedHistory, FeedPreferences, FeedVideo, RankedVideo } from './types.ts'

/** 한 번의 추천 계산에 실제로 들어간 입력(평가 데이터가 같은 결정을 재현할 수 있게 계산 직전에 잡는다). */
export interface RankingContext {
  history: FeedHistory
  excludedArticleIds: string[]
  recentFeedIds: string[]
  rankingOffset: number
  pinnedFeedId?: string
  /** 실제로 순위를 낸 알고리즘(서버 응답 값, 장애 때는 기기 대체 값). 고정 항목만 있으면 비어 있다. */
  algorithmVersion?: string
}

export function createFeedSession(catalog: FeedCatalog, preferences: FeedPreferences, history: () => FeedHistory, firstId?: string,
  rank: Ranker = deviceRanker, hiddenFeedIds: string[] = []) {
  const emitted = new Set<string>()
  let recent: FeedVideo[] = [], count = 0, drained = false
  const preferred = catalog.items.find((video) => video.id === firstId)
  /** 다음 묶음. 순위는 rank(기본: 추천 서비스, 실패 시 기기 계산)가 낸다. 동시에 두 번 부르지 않는다. */
  async function nextWithContext(limit = 8): Promise<{ rows: RankedVideo[], context: RankingContext }> {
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
    const exclude = new Set([...emitted, ...first.map((row) => row.video.articleId)])
    const ranking = limit - first.length > 0
      ? await rank({ items: catalog.items, stocks: catalog.stocks, preferences, history: scoringHistory, exclude,
        limit: limit - first.length, offset: count + first.length, recent: [...recent, ...first.map((row) => row.video)].slice(-2), hiddenFeedIds })
      : { rows: [], algorithmVersion: undefined }
    // 서버가 같은 기사를 다시 주더라도 한 세션에서 한 번만 보인다.
    const ranked = ranking.rows.filter((row) => !exclude.has(row.video.articleId))
    if (ranking.algorithmVersion) context.algorithmVersion = ranking.algorithmVersion
    // 더 줄 영상이 없다고 답하면(서버 카탈로그와 기기 카탈로그 시차 포함) 끝으로 본다.
    if (limit - first.length > 0 && !ranked.length) drained = true
    const result = [...first, ...ranked]
    for (const row of result) emitted.add(row.video.articleId)
    recent = [...recent, ...result.map((row) => row.video)].slice(-2)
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
    get exhausted() { return drained || emitted.size >= new Set(catalog.items.map((video) => video.articleId)).size },
  }
}
