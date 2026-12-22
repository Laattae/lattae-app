import { it } from 'node:test'
import assert from 'node:assert/strict'
import { recommendedReelRoute } from '../src/feed/recommended-entry.ts'
import { deviceRanker, type RankInput, type Ranker } from '../src/feed/ranker.ts'
import type { FeedVideo } from '../src/feed/types.ts'

const video = (id: string): FeedVideo => ({ id, articleId: id, title: id, summary: '', source: '', sourceUrl: null,
  publishedAt: null, mediaPath: `${id}.mp4`, durationSeconds: 20, narrations: [], newsTags: [], stockTags: [], stockCodes: [] })
const items = ['article-low', 'youtube-top', 'article-hidden'].map(video)
const input = { items, stocks: [], preferences: { holdings: [], keywords: [] }, history: {}, hiddenFeedIds: ['article-hidden'] }

it('routes to the highest score rather than diversified display order, excluding hidden videos', async () => {
  let received: RankInput | undefined
  const rank: Ranker = async value => {
    received = value
    return { algorithmVersion: 'test', rows: [
      { video: items[0]!, score: 1, reasons: [], exploration: false },
      { video: items[2]!, score: 100, reasons: [], exploration: false },
      { video: items[1]!, score: 9, reasons: [], exploration: true },
    ] }
  }
  assert.deepEqual(await recommendedReelRoute(input, rank), { name: 'reels', params: { reelId: 'youtube-top' } })
  assert.deepEqual(received?.items.map(v => v.id), ['article-low', 'youtube-top'])
  assert.equal(received?.limit, 2)
  assert.equal(received?.offset, 0)
  assert.deepEqual(received?.recent, [])
})

it('returns no route for an empty catalog without calling ranking', async () => {
  assert.equal(await recommendedReelRoute({ ...input, items: [] }, async () => { throw new Error('must not rank') }), null)
})

it('does not invent a route when ranking returns no eligible videos', async () => {
  assert.equal(await recommendedReelRoute(input, async () => ({ algorithmVersion: 'test', rows: [] })), null)
})

it('uses personal holdings with the established device fallback algorithm', async () => {
  const held = { ...items[1]!, stockCodes: ['005930'] }
  assert.deepEqual(await recommendedReelRoute({ ...input, items: [items[0]!, held],
    preferences: { holdings: [{ code: '005930', weight: 100 }], keywords: [] } }, deviceRanker),
  { name: 'reels', params: { reelId: 'youtube-top' } })
})
