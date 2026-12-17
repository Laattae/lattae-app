import type { FeedAction, FeedHistory, FeedVideo } from './types.ts'
import { updateReaction } from './ranking.ts'

type StorageLike = Pick<Storage, 'getItem' | 'setItem'>

export function createHistory(storage: StorageLike, account: string) {
  const key = `lattae-feed-v1:${encodeURIComponent(account)}`
  let state: FeedHistory = {}
  try {
    const parsed: unknown = JSON.parse(storage.getItem(key) ?? '{}')
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      for (const [id, value] of Object.entries(parsed)) {
        if (!value || typeof value !== 'object') continue
        const entry = value as Record<string, unknown>
        if (!['seenAt', 'watchRatio', 'updatedAt'].every((field) => typeof entry[field] === 'number' && Number.isFinite(entry[field]))) continue
        if (!['liked', 'saved', 'skipped'].every((field) => typeof entry[field] === 'boolean')) continue
        state[id] = { seenAt: Math.max(0, Number(entry.seenAt)), watchRatio: Math.max(0, Math.min(1, Number(entry.watchRatio))),
          updatedAt: Math.max(0, Number(entry.updatedAt)), liked: entry.liked === true, saved: entry.saved === true, skipped: entry.skipped === true }
      }
    }
  } catch { /* Blocked storage or malformed local history starts a fresh in-memory history. */ }
  return {
    read: () => state,
    record(video: FeedVideo, action: FeedAction, now = Date.now()) {
      state[video.id] = updateReaction(state[video.id], video, action, now)
      state = Object.fromEntries(Object.entries(state).sort((a, b) => b[1].updatedAt - a[1].updatedAt).slice(0, 1000))
      try { storage.setItem(key, JSON.stringify(state)) } catch { /* Full/blocked storage: retain this session's state. */ }
      return state[video.id]!
    },
  }
}
