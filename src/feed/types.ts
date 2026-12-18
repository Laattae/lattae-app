export interface FeedTag { key: string; label: string; weight: number; matches?: string[] }
export interface FeedVideo {
  id: string
  articleId: string
  title: string
  summary: string
  source: string
  sourceUrl: string | null
  publishedAt: string | null
  mediaPath: string
  posterPath?: string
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
}
export interface FeedPreferences { holdings: { code: string; weight: number }[]; keywords: string[] }
export interface Reaction {
  seenAt: number
  watchRatio: number
  skipped: boolean
  liked: boolean
  saved: boolean
  updatedAt: number
}
export type FeedHistory = Record<string, Reaction>
export type FeedAction = { type: 'view'; watchedSeconds: number } | { type: 'like' | 'save'; on: boolean }
export interface RankedVideo { video: FeedVideo; score: number; reasons: string[]; exploration: boolean }
