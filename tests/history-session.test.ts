import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { createHistory } from '../src/feed/history.ts'
import { createFeedSession } from '../src/feed/session.ts'
import type { FeedCatalog, FeedVideo } from '../src/feed/types.ts'

const video = (id: string): FeedVideo => ({ id, articleId: id, title: id, summary: '', source: '', sourceUrl: null, publishedAt: null, mediaPath: `${id}.mp4`, durationSeconds: 20, narrations: [], newsTags: [], stockTags: [], stockCodes: [] })
const storage = () => { const map = new Map<string, string>(); return { getItem: (key: string) => map.get(key) ?? null, setItem: (key: string, value: string) => { map.set(key, value) } } }

describe('local recommendation state', () => {
  it('persists reactions across reloads and isolates accounts', () => {
    const disk = storage(), item = video('1')
    createHistory(disk, 'account-a').record(item, { type: 'save', on: true }, 100)
    assert.equal(createHistory(disk, 'account-a').read()['1']!.saved, true)
    assert.deepEqual(createHistory(disk, 'account-b').read(), {})
  })
  it('rejects malformed records and survives unavailable storage', () => {
    const bad = { getItem: () => '{"x":{"seenAt":"bad"}}', setItem: () => { throw new Error('quota') } }
    const history = createHistory(bad, 'a')
    assert.deepEqual(history.read(), {})
    assert.equal(history.record(video('1'), { type: 'like', on: true }).liked, true)
  })
  it('pins a selected video, emits unique bounded batches, and stops', () => {
    const catalog: FeedCatalog = { schemaVersion: 1, provenance: {}, stats: { videos: 3, newsTagged: 0, stockTagged: 0 }, items: ['1', '2', '3'].map(video), stocks: [] }
    const session = createFeedSession(catalog, { holdings: [], keywords: [] }, () => ({}), '3')
    const first = session.next(2), second = session.next(2)
    assert.equal(first[0]!.video.id, '3')
    assert.equal(first.length, 2)
    assert.equal(second.length, 1)
    assert.equal(new Set([...first, ...second].map((row) => row.video.id)).size, 3)
    assert.equal(session.exhausted, true)
    assert.deepEqual(session.next(), [])
  })
})
