export interface FeedTag { key: string; label: string; weight: number; matches?: string[] }
export interface FeedVideo {
  id: string
  articleId: string
  title: string
  summary: string
  source: string
  sourceUrl: string | null
  publishedAt: string | null
  provider?: 'lattae' | 'youtube'
  mediaPath?: string
  posterPath?: string
  youtubeVideoId?: string
  youtubeChannelId?: string
  thumbnailUrl?: string
  contentKind?: 'news' | 'education' | 'analysis' | 'company'
  durationSeconds: number
  narrations: string[]
  newsTags: FeedTag[]
  stockTags: FeedTag[]
  stockCodes: string[]
}
export interface StockProfile { code: string; name: string; aliases: string[]; newsTags: string[]; tags: FeedTag[] }
export interface FeedCatalog {
  schemaVersion: 1
  provenance: Record<string, string>
  stats: { videos: number; newsTagged: number; stockTagged: number }
  items: FeedVideo[]
  stocks: StockProfile[]
  warnings?: string[]
}
export interface FeedPreferences { holdings: { code: string; weight: number }[]; keywords: string[] }
export interface Reaction {
  seenAt: number
  watchRatio: number
  skipped: boolean
  liked: boolean
  saved: boolean
  updatedAt: number
  clocks?: Partial<Record<'impression' | 'click' | 'play' | 'view' | 'like' | 'save', { occurredAt: number; sequence: number; eventId: string }>>
}
export type FeedHistory = Record<string, Reaction>
export type FeedAction = { type: 'view'; watchedSeconds: number; playbackId?: string } | { type: 'play'; watchedSeconds: number; playbackId: string; replay: boolean } | { type: 'like' | 'save'; on: boolean } | { type: 'impression' | 'click' }
export interface RankedVideo { video: FeedVideo; score: number; reasons: string[]; exploration: boolean; recommendationId?: string; position?: number }
