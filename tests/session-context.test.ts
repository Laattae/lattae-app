import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { createFeedSession } from '../src/feed/session.ts'
import { recommend } from '../src/feed/ranking.ts'
import type { FeedCatalog, FeedHistory, FeedVideo } from '../src/feed/types.ts'

const video = (id: string): FeedVideo => ({ id, articleId: `a${id}`, title: id, summary: '', source: '', sourceUrl: null, publishedAt: null, mediaPath: `${id}.mp4`, durationSeconds: 20, narrations: [], newsTags: [], stockTags: [], stockCodes: [] })
const catalog: FeedCatalog = { schemaVersion: 1, provenance: {}, stats: { videos: 6, newsTagged: 0, stockTagged: 0 }, items: ['1', '2', '3', '4', '5', '6'].map(video), stocks: [] }
const prefs = { holdings: [], keywords: [] }

describe('recommendation run inputs', async () => {
  it('captures the pinned item, exclusions, recent items and offset before each batch', async () => {
    const session = createFeedSession(catalog, prefs, () => ({}), '3')
    const first = await session.nextWithContext(2)
    assert.equal(first.context.pinnedFeedId, '3')
    assert.deepEqual(first.context.excludedArticleIds, ['a3'])
    assert.deepEqual(first.context.recentFeedIds, ['3'])
    assert.equal(first.context.rankingOffset, 1)
    assert.equal(first.rows[0]!.video.id, '3')
    const second = await session.nextWithContext(2)
    assert.equal(second.context.pinnedFeedId, undefined)
    assert.deepEqual(new Set(second.context.excludedArticleIds), new Set(first.rows.map((row) => row.video.articleId)))
    assert.equal(second.context.rankingOffset, 2)
    assert.deepEqual(second.context.recentFeedIds, first.rows.map((row) => row.video.id).slice(-2))
  })
  it('records the exact history it ranked with, even if the live cache changes afterwards', async () => {
    let live: FeedHistory = { '2': { seenAt: 1, watchRatio: 1, skipped: false, liked: true, saved: false, updatedAt: 1 } }
    const session = createFeedSession(catalog, prefs, () => live)
    const { rows, context } = await session.nextWithContext(3)
    live = {}
    assert.ok(context.history['2']?.liked)
    // 기록된 입력으로 다시 계산하면 같은 순서가 나온다
    const replay = recommend(catalog.items, catalog.stocks, prefs, context.history, { exclude: new Set(context.excludedArticleIds), limit: 3, offset: context.rankingOffset, recent: [] })
    assert.deepEqual(replay.map((row) => row.video.id), rows.map((row) => row.video.id))
  })
  it('keeps next() behaviour unchanged', async () => {
    const a = createFeedSession(catalog, prefs, () => ({}), '4'), b = createFeedSession(catalog, prefs, () => ({}), '4')
    assert.deepEqual(a.next(3).map((row) => row.video.id), (await b.nextWithContext(3)).rows.map((row) => row.video.id))
    assert.deepEqual(a.next(3).map((row) => row.video.id), (await b.nextWithContext(3)).rows.map((row) => row.video.id))
  })
})
