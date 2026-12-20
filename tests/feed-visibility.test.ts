import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { fetchFeedVisibility } from '../src/feed/visibility.ts'

describe('public feed visibility', () => {
  it('uses no substitute data or request when no API is configured', async () => {
    assert.deepEqual(await fetchFeedVisibility('', async () => { throw new Error('must not fetch') }), new Set())
  })
  it('reads actual hidden IDs and refuses server errors or malformed responses', async () => {
    const seen: string[] = []
    const hidden = await fetchFeedVisibility('https://api.example/', async url => { seen.push(url); return { ok: true, status: 200, json: async () => ({ hiddenFeedIds: ['feed-a'] }) } })
    assert.deepEqual(seen, ['https://api.example/api/feed/visibility']); assert.equal(hidden.has('feed-a'), true)
    await assert.rejects(fetchFeedVisibility('https://api.example', async () => ({ ok: false, status: 503, json: async () => ({}) })), /503/)
    await assert.rejects(fetchFeedVisibility('https://api.example', async () => ({ ok: true, status: 200, json: async () => ({ hiddenFeedIds: [1] }) })), /visibility/i)
  })
})
