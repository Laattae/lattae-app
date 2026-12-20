import { it } from 'node:test'
import assert from 'node:assert/strict'
import { createFeedCatalogClient } from '../src/api/catalog-client.ts'

const empty = { schemaVersion: 1, items: [], stocks: [] }
it('shares the mixed catalog between screen loads and refreshes it after thirty seconds', async () => {
  let time = 0
  const calls: string[] = []
  const client = createFeedCatalogClient({ catalogUrl: '/catalog.json', apiBaseUrl: 'https://api.example', now: () => time,
    fetcher: async url => { calls.push(url); return { ok: true, status: 200, json: async () => url === '/catalog.json' ? empty : { items: [] } } } })
  await Promise.all([client.getCatalog(), client.getCatalog()]); await client.getCatalog()
  assert.deepEqual([...calls].sort(), ['/catalog.json', 'https://api.example/api/feed/youtube'].sort())
  time = 30_000; await client.getCatalog()
  assert.equal(calls.filter(url => url.endsWith('/youtube')).length, 2)
  assert.equal(calls.filter(url => url === '/catalog.json').length, 1)
  time = 300_000; await client.getCatalog()
  assert.equal(calls.filter(url => url === '/catalog.json').length, 2)
})

it('refreshes operations visibility each time and fails closed on an error', async () => {
  let calls = 0
  const client = createFeedCatalogClient({ catalogUrl: '/catalog.json', apiBaseUrl: 'https://api.example',
    fetcher: async () => { calls++; return { ok: calls < 3, status: calls < 3 ? 200 : 503, json: async () => ({ hiddenFeedIds: [`hidden-${calls}`] }) } } })
  const [a, b] = await Promise.all([client.getVisibility(), client.getVisibility()])
  assert.deepEqual(a, b); assert.equal(calls, 1)
  assert.deepEqual(await client.getVisibility(), new Set(['hidden-2']))
  await assert.rejects(client.getVisibility(), /503/)
})

it('retries a failed YouTube catalog rather than keeping stale or invented videos', async () => {
  let calls = 0
  const client = createFeedCatalogClient({ catalogUrl: '/catalog.json', apiBaseUrl: 'https://api.example',
    fetcher: async url => url === '/catalog.json' ? { ok: true, status: 200, json: async () => empty } :
      { ok: ++calls > 1, status: calls > 1 ? 200 : 503, json: async () => ({ items: [] }) } })
  await assert.rejects(client.getCatalog(), /유튜브/)
  assert.deepEqual((await client.getCatalog()).items, [])
  assert.equal(calls, 2)
})
