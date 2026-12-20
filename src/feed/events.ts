/** Raw action log. `view` progress is cumulative per playbackId, not additive. */
export interface FeedEvent {
  eventId: string
  sessionId: string
  feedId: string
  type: 'impression' | 'click' | 'play' | 'view' | 'like' | 'save'
  occurredAt: string
  sequence: number
  source: 'grid' | 'player'
  durationSeconds: number | null
  watchedSeconds?: number
  on?: boolean
  newsTags: string[]
  stockTags: string[]
  stockCodes: string[]
  playbackId?: string
  replay?: boolean
  recommendationId?: string
  position?: number
}
