import { it } from 'node:test'
import assert from 'node:assert/strict'
import { applyUpdate, buildLabel, fetchLatestBuild, parseBuild } from '../src/lib/app-version.ts'

it('reads the server build and rejects malformed version files', async () => {
  assert.deepEqual(parseBuild({ id: 'mjx1-a1b2c3', builtAt: '2026-12-21T00:20:00.000Z' }), { id: 'mjx1-a1b2c3', builtAt: '2026-12-21T00:20:00.000Z' })
  for (const bad of [null, {}, { id: '<script>', builtAt: '2026-12-21T00:00:00Z' }, { id: 'x', builtAt: 'yesterday' }]) assert.equal(parseBuild(bad), null)
  const seen: string[] = []
  const latest = await fetchLatestBuild(async (url, init) => {
    seen.push(String(url)); assert.equal(init?.cache, 'no-store')
    return new Response(JSON.stringify({ id: 'b', builtAt: '2026-12-21T00:00:00Z' }))
  }, 123)
  assert.equal(latest?.id, 'b')
  assert.deepEqual(seen, ['/version.json?t=123'])
  assert.equal(await fetchLatestBuild(async () => new Response('', { status: 404 })), null)
})

it('labels builds in Korea time with a short id', () => {
  assert.equal(buildLabel({ id: 'mjx1-a1b2c3', builtAt: '2026-12-20T15:20:00Z' }), '2026. 12. 21. 00:20 · a1b2c3')
  assert.equal(buildLabel({ id: 'dev', builtAt: '' }), 'dev')
})

function fakeSw(opts: { incoming: boolean; activates: boolean }) {
  const listeners = new Set<() => void>()
  const posted: unknown[] = []
  const worker = { postMessage: (m: unknown) => { posted.push(m); if (opts.activates) setTimeout(() => listeners.forEach((l) => l()), 5) } }
  const registration = { update: async () => undefined, installing: opts.incoming ? worker : null, waiting: null }
  const sw = {
    getRegistration: async () => registration,
    addEventListener: (_: string, l: () => void) => listeners.add(l),
    removeEventListener: (_: string, l: () => void) => listeners.delete(l),
  }
  return { sw: sw as never, posted, listeners }
}
function fakeCaches(names: string[]) {
  const deleted: string[] = []
  return { caches: { keys: async () => names, delete: async (n: string) => { deleted.push(n); return true } } as never, deleted }
}

it('switches to the new service worker and reloads without clearing caches', async () => {
  const { sw, posted, listeners } = fakeSw({ incoming: true, activates: true })
  const { caches, deleted } = fakeCaches(['workbox-precache-v2-x'])
  let reloads = 0
  assert.equal(await applyUpdate({ serviceWorker: sw, caches, reload: () => reloads++, timeoutMs: 1000 }), 'service-worker')
  assert.deepEqual(posted, [{ type: 'SKIP_WAITING' }])
  assert.deepEqual(deleted, [])
  assert.equal(reloads, 1)
  assert.equal(listeners.size, 0)
})

it('falls back to clearing only the precache (keeping the push registration) when no new worker takes over', async () => {
  for (const opts of [{ incoming: false, activates: false }, { incoming: true, activates: false }]) {
    const { sw } = fakeSw(opts)
    const { caches, deleted } = fakeCaches(['workbox-precache-v2-x', 'firebase-messaging', 'feed-media'])
    let reloads = 0
    assert.equal(await applyUpdate({ serviceWorker: sw, caches, reload: () => reloads++, timeoutMs: 20 }), 'cache-cleared')
    assert.deepEqual(deleted, ['workbox-precache-v2-x'])
    assert.equal(reloads, 1)
  }
  let reloads = 0
  assert.equal(await applyUpdate({ reload: () => reloads++ }), 'cache-cleared')
  assert.equal(reloads, 1)
})
