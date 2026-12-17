import { it } from 'node:test'
import assert from 'node:assert/strict'
import { parseRange } from '../scripts/local-feed-media.mjs'

it('serves closed, open and suffix video ranges and rejects malformed ranges', () => {
  assert.deepEqual(parseRange('bytes=0-99', 1000), { start: 0, end: 99 })
  assert.deepEqual(parseRange('bytes=100-', 1000), { start: 100, end: 999 })
  assert.deepEqual(parseRange('bytes=-100', 1000), { start: 900, end: 999 })
  assert.deepEqual(parseRange('bytes=990-2000', 1000), { start: 990, end: 999 })
  assert.equal(parseRange('bytes=1000-', 1000), false)
  assert.equal(parseRange('bytes=10-1', 1000), false)
  assert.equal(parseRange('bytes=-0', 1000), false)
  assert.equal(parseRange('bytes=0-1,5-9', 1000), false)
  assert.equal(parseRange(undefined, 1000), null)
})
