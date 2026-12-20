import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { createServerRanker, DEVICE_FALLBACK_VERSION, deviceRanker, parseRanking, rankingRequest, type RankInput } from '../src/feed/ranker.ts'
import { createFeedSession } from '../src/feed/session.ts'
import type { FeedCatalog, FeedVideo } from '../src/feed/types.ts'

const video = (id: string): FeedVideo => ({ id, articleId: `a${id}`, title: id, summary: '', source: '', sourceUrl: null, publishedAt: null, mediaPath: `${id}.mp4`, durationSeconds: 20, narrations: [], newsTags: [], stockTags: [], stockCodes: [] })
const items = ['1', '2', '3', '4'].map(video)
const catalog: FeedCatalog = { schemaVersion: 1, provenance: {}, stats: { videos: 4, newsTagged: 0, stockTagged: 0 }, items, stocks: [] }
const input = (over: Partial<RankInput> = {}): RankInput => ({ items, stocks: [], preferences: { holdings: [], keywords: ['바이오'] },
  history: { '2': { seenAt: 1, watchRatio: 0.5, skipped: false, liked: true, saved: false, updatedAt: 1, clocks: { like: { occurredAt: 1, sequence: 1, eventId: 'e' } } } },
  exclude: new Set(['a1']), limit: 2, offset: 3, recent: [items[0]!, items[1]!, items[2]!], hiddenFeedIds: ['9'], ...over })
const row = (feedId: string, score = 1) => ({ feedId, articleId: feedId, position: 0, score, reasons: ['관심 주제 관련 뉴스'], exploration: false })

describe('server ranking', () => {
  it('sends preferences, trimmed history and paging without the catalog', () => {
    const body = rankingRequest(input())
    assert.deepEqual(Object.keys(body).sort(), ['history', 'options', 'preferences'])
    assert.deepEqual(body.history['2'], { seenAt: 1, watchRatio: 0.5, skipped: false, liked: true, saved: false, updatedAt: 1 })
    assert.deepEqual(body.options, { limit: 2, offset: 3, exclude: ['a1'], recent: ['2', '3'], excludeFeedIds: ['9'] })
  })
  it('maps server rows onto local catalog items and drops unknown or repeated ids', () => {
    const result = parseRanking({ algorithmVersion: 'tag-affinity-v2', items: [row('3', 2), row('missing'), row('3'), row('2')] }, items)
    assert.equal(result.algorithmVersion, 'tag-affinity-v2')
    assert.deepEqual(result.rows.map((r) => [r.video.id, r.score]), [['3', 2], ['2', 1]])
  })
  it('rejects malformed responses', () => {
    assert.throws(() => parseRanking({ items: [] }, items))
    assert.throws(() => parseRanking({ algorithmVersion: 'v', items: [{ ...row('1'), score: Number.NaN }] }, items))
    assert.throws(() => parseRanking({ algorithmVersion: 'v', items: [{ ...row('1'), reasons: [1] }] }, items))
  })
  it('falls back to the same algorithm on the device and labels it', async () => {
    let failures = 0
    const ranker = createServerRanker(async () => { throw new Error('503') }, () => { failures++ })
    const result = await ranker(input())
    const local = await deviceRanker(input())
    assert.equal(failures, 1)
    assert.equal(result.algorithmVersion, DEVICE_FALLBACK_VERSION)
    assert.deepEqual(result.rows.map((r) => r.video.id), local.rows.map((r) => r.video.id))
  })
  it('session records the served algorithm and never repeats an article', async () => {
    const ranker = createServerRanker(async () => ({ algorithmVersion: 'reco-ml-v3', items: [row('2'), row('3')] }))
    const session = createFeedSession(catalog, { holdings: [], keywords: [] }, () => ({}), '2', ranker)
    const first = await session.nextWithContext(3)
    assert.deepEqual(first.rows.map((r) => r.video.id), ['2', '3'])
    assert.equal(first.context.algorithmVersion, 'reco-ml-v3')
    const second = await session.nextWithContext(3)
    assert.deepEqual(second.rows, [])
    assert.equal(session.exhausted, true)
  })
})
