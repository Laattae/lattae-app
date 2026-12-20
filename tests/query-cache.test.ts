import { it } from 'node:test'
import assert from 'node:assert/strict'
import { createQueryCache } from '../src/api/query-cache.ts'

it('expires successful reads from completion time, including cached null results', async () => {
  let time = 0, calls = 0
  const cache = createQueryCache({ now: () => time })
  const load = async () => { calls++; time += 50; return null }
  assert.equal(await cache.get('missing', load, 100), null)
  time = 149; await cache.get('missing', load, 100); assert.equal(calls, 1)
  time = 150; await cache.get('missing', load, 100); assert.equal(calls, 2)
})

it('does not let an invalidated in-flight response replace a newer value', async () => {
  const cache = createQueryCache()
  let release!: (value: string) => void, started!: () => void
  const ready = new Promise<void>(resolve => { started = resolve })
  const old = cache.get('key', () => { started(); return new Promise<string>(resolve => { release = resolve }) }, 1000)
  await ready; cache.clear()
  assert.equal(await cache.get('key', async () => 'new', 1000), 'new')
  release('old'); await old
  assert.equal(await cache.get('key', async () => 'unexpected', 1000), 'new')
})

it('zero TTL merges only concurrent reads and does not reuse an earlier visibility result', async () => {
  const cache = createQueryCache(); let calls = 0
  const load = async () => new Set([String(++calls)])
  const [a, b] = await Promise.all([cache.get('visibility', load, 0), cache.get('visibility', load, 0)])
  assert.deepEqual(a, b)
  assert.notEqual(a, b)
  assert.deepEqual(await cache.get('visibility', load, 0), new Set(['2']))
})

it('bounds distinct cached queries instead of retaining every search', async () => {
  const cache = createQueryCache({ maxEntries: 2 }); let calls = 0
  for (const key of ['a', 'b', 'c', 'a']) await cache.get(key, async () => ++calls, 1000)
  assert.equal(calls, 4)
})
