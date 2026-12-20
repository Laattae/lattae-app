import type { FeedEvent } from './events.ts'
import type { FeedAction, FeedHistory, FeedVideo } from './types.ts'
import { updateReaction } from './ranking.ts'

export function makeFeedEvent(video: FeedVideo, action: FeedAction, meta: { sessionId: string; sequence: number; source: 'grid' | 'player'; now?: number; recommendationId?: string; position?: number }): FeedEvent {
  if (video.provider === 'youtube' && (action.type === 'view' || action.type === 'play')) throw new Error('유튜브 재생·시청 지표는 수집하지 않습니다.')
  return {
    eventId: crypto.randomUUID(), sessionId: meta.sessionId, sequence: meta.sequence,
    feedId: video.id, type: action.type, source: meta.source, occurredAt: new Date(meta.now ?? Date.now()).toISOString(),
    durationSeconds: video.provider === 'youtube' ? null : video.durationSeconds, newsTags: video.newsTags.map(tag => tag.key),
    stockTags: video.stockTags.map(tag => tag.key), stockCodes: [...video.stockCodes],
    ...(action.type === 'view' || action.type === 'play' ? { watchedSeconds: action.watchedSeconds, playbackId: action.playbackId } : {}),
    ...(action.type === 'play' ? { replay: action.replay } : {}),
    ...(action.type === 'like' || action.type === 'save' ? { on: action.on } : {}),
    ...(meta.recommendationId ? {recommendationId:meta.recommendationId,position:meta.position} : {}),
  }
}

export function restoreFeedHistory(server: FeedHistory, pending: FeedEvent[], videos: FeedVideo[]): FeedHistory {
  const out: FeedHistory = structuredClone(server)
  const catalog = new Map(videos.map(video => [video.id, video]))
  for (const event of [...pending].sort((a,b) => Date.parse(a.occurredAt)-Date.parse(b.occurredAt) || a.sequence-b.sequence || a.eventId.localeCompare(b.eventId))) {
    const video = catalog.get(event.feedId)
    if (!video) continue
    const now = Date.parse(event.occurredAt), previous = out[event.feedId]
    const clock = previous?.clocks?.[event.type]
    const newer = !clock || now > clock.occurredAt || (now === clock.occurredAt && (event.sequence > clock.sequence || (event.sequence === clock.sequence && event.eventId > clock.eventId)))
    const action: FeedAction = event.type === 'view' ? {type:'view',watchedSeconds:event.watchedSeconds ?? 0} :
      event.type === 'play' ? {type:'play',watchedSeconds:event.watchedSeconds ?? 0,playbackId:event.playbackId ?? '',replay:event.replay === true} :
      event.type === 'like' || event.type === 'save' ? {type:event.type,on:event.on === true} : {type:event.type}
    const next = newer ? updateReaction(previous,video,action,now) : { ...previous! }
    if (event.type === 'view') next.watchRatio = Math.max(next.watchRatio,Math.min(1,(event.watchedSeconds ?? 0)/Math.max(1,event.durationSeconds ?? 1)))
    if (next.watchRatio >= 0.1) next.skipped = false
    next.updatedAt = Math.max(previous?.updatedAt ?? 0, now)
    next.seenAt = Math.max(previous?.seenAt ?? 0, now)
    next.clocks = { ...previous?.clocks, ...(newer ? {[event.type]:{occurredAt:now,sequence:event.sequence,eventId:event.eventId}} : {}) }
    out[event.feedId] = next
  }
  return out
}
