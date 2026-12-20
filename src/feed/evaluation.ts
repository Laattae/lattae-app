import type { FeedCatalog, FeedHistory, FeedPreferences, FeedTag, RankedVideo, Reaction } from './types.ts'

export const ALGORITHM_VERSION = 'tag-affinity-v2'

export interface RecommendationRun {
  eventId: string
  sessionId: string
  occurredAt: string
  algorithmVersion: string
  catalogVersion: string
  source: 'grid' | 'player'
  trigger: 'initial' | 'append' | 'search'
  query?: string
  candidateCount: number
  candidateIds: string[]
  preferences: FeedPreferences
  history: Record<string, Omit<Reaction, 'clocks'>>
  excludedArticleIds: string[]
  recentFeedIds: string[]
  rankingOffset: number
  pinnedFeedId?: string
  items: {
    feedId: string
    articleId: string
    position: number
    score: number
    reasons: string[]
    exploration: boolean
    /** This ranker is deterministic; a random selection probability cannot be inferred. */
    selectionProbability: null
    snapshot: null | {
      title: string
      summary: string
      publishedAt: string | null
      durationSeconds: number
      newsTags: FeedTag[]
      stockTags: FeedTag[]
      stockCodes: string[]
    }
  }[]
}

function canonicalJson(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(item => canonicalJson(item) ?? 'null').join(',')}]`
  if (value && typeof value === 'object') {
    return `{${Object.entries(value).filter(([, item]) => item !== undefined).sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0)
      .map(([key, item]) => `${JSON.stringify(key)}:${canonicalJson(item)}`).join(',')}}`
  }
  return JSON.stringify(value)
}

export async function createRecommendationRun(input: {
  catalog: FeedCatalog
  preferences: FeedPreferences
  rows: RankedVideo[]
  source: RecommendationRun['source']
  trigger: RecommendationRun['trigger']
  sessionId: string
  query?: string
  history?: FeedHistory
  excludedArticleIds?: string[]
  recentFeedIds?: string[]
  rankingOffset?: number
  pinnedFeedId?: string
  /** 순위를 낸 알고리즘(추천 서비스 응답 값 또는 기기 대체 값). 없으면 ALGORITHM_VERSION. */
  algorithmVersion?: string
}): Promise<RecommendationRun> {
  if (input.rows.length > 100) throw new Error('A recommendation run supports at most 100 items')
  if (input.rows.some(row => !Number.isFinite(row.score))) throw new Error('Recommendation score must be finite')
  if (Object.keys(input.history ?? {}).length > 1000 || (input.excludedArticleIds?.length ?? 0) > 10000 ||
    (input.recentFeedIds?.length ?? 0) > 2 || !Number.isInteger(input.rankingOffset ?? 0) ||
    (input.rankingOffset ?? 0) < 0 || (input.rankingOffset ?? 0) > 10000) throw new Error('Recommendation context exceeds supported bounds')
  // Clone synchronously before hashing yields, so every field describes the same decision.
  const snapshot = structuredClone(input)
  const occurredAt = new Date().toISOString(), eventId = crypto.randomUUID()
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(canonicalJson(snapshot.catalog)))
  const catalogVersion = [...new Uint8Array(bytes)].map(value => value.toString(16).padStart(2, '0')).join('')
  const tags = (values: FeedTag[]) => values.map(({ key, label, weight }) => ({ key, label, weight }))
  return {
    eventId, sessionId: snapshot.sessionId, occurredAt, algorithmVersion: snapshot.algorithmVersion ?? ALGORITHM_VERSION, catalogVersion,
    source: snapshot.source, trigger: snapshot.trigger,
    ...(snapshot.query === undefined ? {} : { query: snapshot.query.slice(0, 200) }),
    candidateCount: snapshot.catalog.items.length, candidateIds: snapshot.catalog.items.map(video => video.id),
    preferences: snapshot.preferences,
    history: Object.fromEntries(Object.entries(snapshot.history ?? {}).map(([id, reaction]) => {
      const { seenAt, watchRatio, skipped, liked, saved, updatedAt } = reaction
      return [id, { seenAt, watchRatio, skipped, liked, saved, updatedAt }]
    })),
    excludedArticleIds: snapshot.excludedArticleIds ?? [], recentFeedIds: snapshot.recentFeedIds ?? [], rankingOffset: snapshot.rankingOffset ?? 0,
    ...(snapshot.pinnedFeedId === undefined ? {} : { pinnedFeedId: snapshot.pinnedFeedId }),
    items: snapshot.rows.map(({ video, score, reasons, exploration }, position) => ({
      feedId: video.id, articleId: video.articleId, position, score, reasons, exploration, selectionProbability: null,
      snapshot: video.provider === 'youtube' ? null : { title: video.title, summary: video.summary, publishedAt: video.publishedAt, durationSeconds: video.durationSeconds,
        newsTags: tags(video.newsTags), stockTags: tags(video.stockTags), stockCodes: video.stockCodes },
    })),
  }
}
