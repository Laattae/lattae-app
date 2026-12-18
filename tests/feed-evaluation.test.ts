import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { ALGORITHM_VERSION, createRecommendationRun } from '../src/feed/evaluation.ts'
import type { FeedCatalog, FeedPreferences, FeedVideo, RankedVideo } from '../src/feed/types.ts'

const video = (id: string): FeedVideo => ({ id, articleId: `article-${id}`, title: `Title ${id}`, summary: 'Summary', source: 'NEWS',
  sourceUrl: null, publishedAt: '2026-12-18T00:00:00Z', mediaPath: `${id}.mp4`, durationSeconds: 20, narrations: [],
  newsTags: [{ key: 'economy', label: '경제', weight: 0.75, matches: ['증시'] }],
  stockTags: [{ key: 'semiconductor', label: '반도체', weight: 1 }], stockCodes: ['005930'] })
function fixture() {
  const items = [video('a'), video('b')]
  const catalog: FeedCatalog = { schemaVersion: 1, provenance: { source: 'fixture' }, stats: { videos: 2, newsTagged: 2, stockTagged: 2 }, items, stocks: [] }
  const preferences: FeedPreferences = { holdings: [{ code: '005930', weight: 50 }], keywords: ['경제'] }
  const rows: RankedVideo[] = [{ video: items[1]!, score: 3.14, reasons: ['보유 종목'], exploration: false },
    { video: items[0]!, score: -0.5, reasons: ['탐색'], exploration: true }]
  return { catalog, preferences, rows, source: 'grid' as const, trigger: 'initial' as const, sessionId: '10000000-0000-4000-8000-000000000000' }
}
const canonical = (value: unknown): string => {
  if (Array.isArray(value)) return `[${value.map(canonical).join(',')}]`
  if (value && typeof value === 'object') return `{${Object.keys(value).sort().map(key => `${JSON.stringify(key)}:${canonical((value as Record<string, unknown>)[key])}`).join(',')}}`
  return JSON.stringify(value)
}

describe('recommendation evaluation dataset', () => {
  it('records exact catalog identity, candidate pool, algorithm version, order, and scoring context', async () => {
    const input = fixture(), before = Date.now()
    const run = await createRecommendationRun(input)
    assert.equal(ALGORITHM_VERSION, 'tag-affinity-v2')
    assert.equal(run.algorithmVersion, ALGORITHM_VERSION)
    assert.match(run.eventId, /^[0-9a-f-]{36}$/)
    assert.ok(Date.parse(run.occurredAt) >= before)
    assert.equal(run.sessionId, input.sessionId)
    assert.equal(run.catalogVersion, createHash('sha256').update(canonical(input.catalog)).digest('hex'))
    assert.deepEqual(run.candidateIds, ['a', 'b'])
    assert.equal(run.candidateCount, 2)
    assert.equal(run.source, 'grid'); assert.equal(run.trigger, 'initial')
    assert.deepEqual(run.preferences, input.preferences)
    assert.deepEqual(run.items.map(item => [item.feedId, item.articleId, item.position, item.score, item.exploration]),
      [['b', 'article-b', 0, 3.14, false], ['a', 'article-a', 1, -0.5, true]])
    assert.deepEqual(run.items.map(item => item.selectionProbability), [null, null])
    assert.deepEqual(run.items[0]!.reasons, ['보유 종목'])
    assert.deepEqual(run.items[0]!.snapshot.newsTags, [{ key: 'economy', label: '경제', weight: 0.75 }])
  })

  it('canonicalizes property order and changes the version when any catalog evidence changes', async () => {
    const input = fixture(), first = await createRecommendationRun(input)
    const reordered = Object.fromEntries(Object.entries(input.catalog).reverse()) as unknown as FeedCatalog
    assert.equal((await createRecommendationRun({ ...input, catalog: reordered })).catalogVersion, first.catalogVersion)
    input.catalog.items[0]!.summary = 'Changed article evidence'
    assert.notEqual((await createRecommendationRun(input)).catalogVersion, first.catalogVersion)
  })

  it('retains immutable snapshots even if input data changes while hashing or after creation', async () => {
    const input = fixture(), pending = createRecommendationRun(input)
    input.preferences.holdings[0]!.weight = 1
    input.rows[0]!.video.newsTags[0]!.weight = 0
    input.rows[0]!.reasons.push('changed')
    const run = await pending
    assert.equal(run.preferences.holdings[0]!.weight, 50)
    assert.equal(run.items[0]!.snapshot.newsTags[0]!.weight, 0.75)
    assert.deepEqual(run.items[0]!.reasons, ['보유 종목'])
    assert.equal(run.items[0]!.selectionProbability, null)
  })

  it('rejects oversized runs and non-finite scores instead of silently corrupting evaluation data', async () => {
    const input = fixture()
    await assert.rejects(createRecommendationRun({ ...input, rows: Array.from({ length: 101 }, () => input.rows[0]!) }), /100/)
    input.rows[0]!.score = Number.NaN
    await assert.rejects(createRecommendationRun(input), /score/i)
  })

  it('preserves bounded search context without inventing a query on other runs', async () => {
    assert.equal((await createRecommendationRun(fixture())).query, undefined)
    assert.equal((await createRecommendationRun({ ...fixture(), trigger: 'search', query: '가'.repeat(250) })).query, '가'.repeat(200))
  })

  it('snapshots positive and negative ranking interests without transport clocks', async () => {
    const history = {
      a: { seenAt: 100, watchRatio: 1, skipped: false, liked: true, saved: true, updatedAt: 200,
        clocks: { like: { occurredAt: 200, sequence: 2, eventId: 'clock-only' } } },
      b: { seenAt: 300, watchRatio: 0.01, skipped: true, liked: false, saved: false, updatedAt: 300 },
    }
    const excludedArticleIds = ['article-used'], recentFeedIds = ['recent-1', 'recent-2']
    const pending = createRecommendationRun({ ...fixture(), history, excludedArticleIds, recentFeedIds, rankingOffset: 16, pinnedFeedId: 'b' })
    history.a.liked = false; history.b.skipped = false
    excludedArticleIds.push('late-exclusion'); recentFeedIds[0] = 'changed'
    const run = await pending
    assert.equal(run.algorithmVersion, 'tag-affinity-v2')
    assert.deepEqual(run.history.a, { seenAt: 100, watchRatio: 1, skipped: false, liked: true, saved: true, updatedAt: 200 })
    assert.deepEqual(run.history.b, { seenAt: 300, watchRatio: 0.01, skipped: true, liked: false, saved: false, updatedAt: 300 })
    assert.deepEqual(run.excludedArticleIds, ['article-used'])
    assert.deepEqual(run.recentFeedIds, ['recent-1', 'recent-2'])
    assert.equal(run.rankingOffset, 16); assert.equal(run.pinnedFeedId, 'b')
  })

  it('provides explicit cold-start context and rejects out-of-contract context sizes', async () => {
    const run = await createRecommendationRun(fixture())
    assert.deepEqual(run.history, {}); assert.deepEqual(run.excludedArticleIds, []); assert.deepEqual(run.recentFeedIds, [])
    assert.equal(run.rankingOffset, 0); assert.equal(run.pinnedFeedId, undefined)
    await assert.rejects(createRecommendationRun({ ...fixture(), excludedArticleIds: Array(10001).fill('a') }), /context/i)
    await assert.rejects(createRecommendationRun({ ...fixture(), recentFeedIds: ['a', 'b', 'c'] }), /context/i)
    await assert.rejects(createRecommendationRun({ ...fixture(), rankingOffset: 10001 }), /context/i)
  })
})
