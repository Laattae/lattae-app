import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { createEventSync, createIndexedDbQueue, type QueueStore } from '../src/feed/outbox.ts'
import type { FeedEvent } from '../src/feed/events.ts'

const event = (number: number): FeedEvent => ({
  eventId: `00000000-0000-4000-8000-${String(number).padStart(12, '0')}`,
  sessionId: '10000000-0000-4000-8000-000000000000', feedId: 'feed-1', type: 'like', on: true,
  occurredAt: '2026-12-18T00:00:00.000Z', sequence: number, source: 'player', durationSeconds: 20,
  newsTags: ['finance'], stockTags: [], stockCodes: ['005930'],
})

function memoryQueue(): QueueStore {
  const rows = new Map<string, Map<string, FeedEvent>>()
  return {
    async put(account, value) {
      if (!rows.has(account)) rows.set(account, new Map())
      rows.get(account)!.set(value.eventId, structuredClone(value))
    },
    async list(account, limit = 50) { return [...(rows.get(account)?.values() ?? [])].slice(0, limit) },
    async remove(account, ids) { ids.forEach((id) => rows.get(account)?.delete(id)) },
  }
}

function deferred<T>() {
  let resolve!: (value: T) => void
  const promise = new Promise<T>((done) => { resolve = done })
  return { promise, resolve }
}

describe('durable feed event delivery', () => {
  it('retains failed events and retries the same IDs after recreating the worker', async () => {
    const store = memoryQueue(), original = event(1), errors: unknown[] = []
    await store.put('a', original)
    await createEventSync({ account: 'a', store, isActive: () => true,
      send: async () => { throw new Error('offline') }, onError: (error) => errors.push(error) }).flush()
    assert.deepEqual(await store.list('a'), [original])
    assert.equal(errors.length, 1)
    await createEventSync({ account: 'a', store, isActive: () => true,
      send: async (batch) => { assert.deepEqual(batch, [original]); return batch.map((item) => item.eventId) } }).flush()
    assert.deepEqual(await store.list('a'), [])
  })

  it('deletes only acknowledgments from the sent batch and keeps unacknowledged events', async () => {
    const store = memoryQueue(), first = event(1), second = event(2), added = event(3)
    await store.put('a', first); await store.put('a', second)
    let calls = 0
    await createEventSync({ account: 'a', store, isActive: () => true, send: async () => {
      calls++; await store.put('a', added)
      return [first.eventId, added.eventId, 'not-a-sent-id']
    } }).flush()
    assert.equal(calls, 1)
    assert.deepEqual((await store.list('a')).map((value) => value.eventId), [second.eventId, added.eventId])
  })

  it('serializes concurrent flushes and preserves events queued during a request', async () => {
    const store = memoryQueue(), gate = deferred<string[]>(), started = deferred<void>()
    await store.put('a', event(1))
    let calls = 0
    const sync = createEventSync({ account: 'a', store, isActive: () => true, send: async (batch) => {
      calls++
      if (calls === 1) { started.resolve(); return gate.promise }
      return batch.map((value) => value.eventId)
    } })
    const one = sync.flush(), two = sync.flush()
    await started.promise
    await store.put('a', event(2))
    gate.resolve([event(1).eventId])
    await Promise.all([one, two])
    assert.equal(calls, 2)
    assert.deepEqual(await store.list('a'), [])
  })

  it('isolates accounts, stops before a send if the account changes, and does not spin without acknowledgments', async () => {
    const store = memoryQueue()
    await store.put('a', event(1)); await store.put('b', event(2))
    let calls = 0, active = false
    const sync = createEventSync({ account: 'a', store, isActive: () => active, send: async () => { calls++; return [] } })
    await sync.flush(); assert.equal(calls, 0)
    active = true
    await sync.flush(); assert.equal(calls, 1)
    assert.equal((await store.list('a')).length, 1)
    assert.equal((await store.list('b')).length, 1)
    const switchingStore = { ...store, list: async (account: string, limit?: number) => {
      const batch = await store.list(account, limit); active = false; return batch
    } }
    active = true
    await createEventSync({ account: 'a', store: switchingStore, isActive: () => active,
      send: async () => { throw new Error('must not send after switch') } }).flush()
    assert.equal((await store.list('a')).length, 1)
  })

  it('acknowledges an in-flight old-account request without sending subsequent batches as another account', async () => {
    const store = memoryQueue()
    for (let index = 0; index < 51; index++) await store.put('a', event(index))
    let active = true, calls = 0
    await createEventSync({ account: 'a', store, isActive: () => active, send: async (batch) => {
      assert.equal(batch.length, 50); calls++; active = false
      return batch.map((value) => value.eventId)
    } }).flush()
    assert.equal(calls, 1)
    assert.equal((await store.list('a')).length, 1)
  })

  it('limits a flush to ten batches so a growing queue cannot monopolize the page', async () => {
    const store = memoryQueue()
    for (let index = 0; index < 501; index++) await store.put('a', event(index))
    let calls = 0
    await createEventSync({ account: 'a', store, isActive: () => true,
      send: async (batch) => { calls++; assert.ok(batch.length <= 50); return batch.map((value) => value.eventId) } }).flush()
    assert.equal(calls, 10)
    assert.equal((await store.list('a')).length, 1)
  })

  it('retains events if deleting acknowledged records fails', async () => {
    const store = memoryQueue(), errors: unknown[] = []
    await store.put('a', event(1))
    await createEventSync({ account: 'a', store: { ...store, remove: async () => { throw new Error('disk') } },
      isActive: () => true, send: async (batch) => batch.map((value) => value.eventId),
      onError: (error) => errors.push(error) }).flush()
    assert.equal((await store.list('a')).length, 1)
    assert.equal(errors.length, 1)
  })

  it('reports unavailable durable browser storage instead of silently dropping events', async () => {
    const queue = createIndexedDbQueue()
    await assert.rejects(queue.put('a', event(1)), /IndexedDB/)
  })

  it('supports a separate typed recommendation queue with batches of ten', async () => {
    const pending = new Map(Array.from({ length: 12 }, (_, index) => [String(index), { eventId: String(index), algorithmVersion: 'v2' }]))
    const store: QueueStore<{ eventId: string; algorithmVersion: string }> = {
      async put(_account, value) { pending.set(value.eventId, value) },
      async list(_account, limit = 50) { return [...pending.values()].slice(0, limit) },
      async remove(_account, ids) { ids.forEach(id => pending.delete(id)) },
    }
    const sizes: number[] = []
    await createEventSync({ account: 'recommendations:a', store, batchSize: 10, isActive: () => true, send: async batch => {
      sizes.push(batch.length); assert.equal(batch[0]!.algorithmVersion, 'v2'); return batch.map(value => value.eventId)
    } }).flush()
    assert.deepEqual(sizes, [10, 2])
    assert.equal(pending.size, 0)
  })
})
