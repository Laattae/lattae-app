import { it } from 'node:test'
import assert from 'node:assert/strict'
import { validateMindmap, filterMindmap, nodeEvidence, connectedNodes } from '../src/mindmap/model.ts'
import { createMindmapClient } from '../src/api/mindmap-client.ts'
import type { MindmapData } from '../src/mindmap/types.ts'

const sample = (): MindmapData => ({ days: 7, generatedAt: '2026-12-21T01:00:00Z', coverage: { matchedArticles: 2, truncated: false, method: 'literal-title-summary-v1' },
  nodes: [
    { id: 'stock:034730', label: 'SK', type: 'stock', stockCode: '034730', subscribed: true, weight: 1, articleCount: 2, evidenceIds: ['news1', 'news2'] },
    { id: 'person:choi', label: '최태원', type: 'person', stockCode: null, subscribed: false, weight: .8, articleCount: 1, evidenceIds: ['news1'] },
    { id: 'keyword:chip', label: '반도체', type: 'keyword', stockCode: null, subscribed: false, weight: .3, articleCount: 1, evidenceIds: ['news2'] },
    { id: 'stock:000660', label: 'SK하이닉스', type: 'stock', stockCode: '000660', subscribed: false, weight: .5, articleCount: 1, evidenceIds: ['news2'] },
    { id: 'stock:005930', label: '삼성전자', type: 'stock', stockCode: '005930', subscribed: true, weight: 0, articleCount: 0, evidenceIds: [] },
  ], edges: [
    { id: 'edge1', source: 'stock:034730', target: 'person:choi', weight: .8, evidenceIds: ['news1'] },
    { id: 'edge2', source: 'stock:034730', target: 'keyword:chip', weight: .3, evidenceIds: ['news2'] },
    { id: 'edge3', source: 'stock:034730', target: 'stock:000660', weight: .5, evidenceIds: ['news2'] },
  ], evidence: [
    { id: 'news1', title: '최태원 SK 회장, 경영 현안 논의', url: 'https://example.com/news/1', source: '머니투데이', publishedAt: '2026-12-20T03:00:00Z', snippet: '최태원 SK 회장이 경영 현안을 논의했다.' },
    { id: 'news2', title: 'SK와 SK하이닉스, 반도체 산업 동향', url: 'https://example.com/news/2', source: '전자신문', publishedAt: null, snippet: 'SK와 SK하이닉스의 반도체 산업 소식.' },
  ] })

it('validates real-source graphs and preserves zero-evidence subscribed roots and publication nulls', () => {
  const result = validateMindmap(sample(), 7)
  assert.equal(result.nodes[0]!.stockCode, '034730')
  assert.equal(result.evidence[1]!.publishedAt, null)
  assert.equal(result.nodes[4]!.articleCount, 0)
})

it('rejects invented ungrounded nodes, unsafe article URLs, dangling references and invalid weights', () => {
  for (const mutate of [
    (g: MindmapData) => { g.nodes[1]!.evidenceIds = [] },
    (g: MindmapData) => { g.edges[0]!.evidenceIds = ['missing'] },
    (g: MindmapData) => { g.edges[0]!.target = 'missing' },
    (g: MindmapData) => { g.evidence[0]!.url = 'javascript:alert(1)' },
    (g: MindmapData) => { g.evidence[0]!.url = 'https://secret@example.com/' },
    (g: MindmapData) => { g.nodes[1]!.weight = Number.NaN },
    (g: MindmapData) => { g.nodes[1]!.weight = 2 },
    (g: MindmapData) => { g.nodes[1]!.subscribed = true },
    (g: MindmapData) => { g.nodes[1]!.id = g.nodes[0]!.id },
  ]) {
    const value = sample(); mutate(value)
    assert.throws(() => validateMindmap(value, 7), /형식|근거|응답/)
  }
  assert.throws(() => validateMindmap(sample(), 30), /기간|응답/)
})

it('combines type, weight, subscription focus and search filters without orphan edges', () => {
  const data = sample()
  const filtered = filterMindmap(data, { types: ['person'], minWeight: .5, query: '최 태원', stockCode: '034730' })
  assert.deepEqual(filtered.nodes.map(n => n.id), ['stock:034730', 'person:choi'])
  assert.deepEqual(filtered.edges.map(e => e.id), ['edge1'])
  assert.equal(data.nodes.length, 5)
  assert.deepEqual(filterMindmap(data, { stockCode: '005930' }).nodes.map(n => n.id), ['stock:005930'])
  assert.deepEqual(filterMindmap(data, { query: 'not present' }).edges, [])
})

it('shows only cited articles for a node and directly linked nodes, preserving article date honesty', () => {
  const graph = sample()
  assert.deepEqual(nodeEvidence(graph, 'person:choi').map(e => e.id), ['news1'])
  assert.deepEqual(connectedNodes(graph, 'person:choi').map(n => n.label), ['SK'])
  assert.deepEqual(nodeEvidence(graph, 'missing'), [])
})

it('searching a held stock does not expose unrelated satellites of other held stocks', () => {
  const filtered = filterMindmap(sample(), { query: '삼성전자' })
  assert.ok(filtered.nodes.every(n => n.subscribed))
  assert.deepEqual(filtered.edges, [])
})

function fixture() {
  let uid: string | null = 'alice', now = 0, calls = 0
  const deps = { enabled: true, currentUser: async () => uid ? { uid } : null,
    fetchGraph: async (days: 7 | 30, owner: string) => { calls++; assert.equal(owner, uid); return { ...sample(), days } }, now: () => now }
  return { deps, calls: () => calls, setUser: (value: string | null) => { uid = value }, advance: (ms: number) => { now += ms } }
}

it('coalesces private graph reads by period and expires them without sharing mutable graph instances', async () => {
  const f = fixture(), client = createMindmapClient(f.deps)
  const [a, b] = await Promise.all([client.load(7), client.load(7)])
  assert.equal(f.calls(), 1)
  a.nodes[0]!.label = 'changed'
  assert.equal(b.nodes[0]!.label, 'SK')
  await client.load(30); assert.equal(f.calls(), 2)
  f.advance(60_001); await client.load(7); assert.equal(f.calls(), 3)
  await client.load(7, true); assert.equal(f.calls(), 4)
})

it('does not use another account’s graph cache and never queries without login/configuration', async () => {
  const f = fixture(), client = createMindmapClient(f.deps)
  await client.load(7)
  f.setUser('bob'); await client.load(7)
  assert.equal(f.calls(), 2)
  f.setUser(null); await assert.rejects(client.load(7), /로그인/)
  await assert.rejects(createMindmapClient({ ...f.deps, enabled: false }).load(7), /연결|설정/)
  assert.equal(f.calls(), 2)
})

it('rejects responses from an account or refresh invalidated while the request was pending', async () => {
  const f = fixture(); let release!: (value: MindmapData) => void, started!: () => void
  const ready = new Promise<void>(resolve => { started = resolve })
  f.deps.fetchGraph = () => { started(); return new Promise(resolve => { release = resolve }) }
  const client = createMindmapClient(f.deps), pending = client.load(7)
  await ready; f.setUser('bob'); release(sample())
  await assert.rejects(pending, /계정|변경/)
})

it('surfaces service and validation failures and retries rather than caching a fake empty graph', async () => {
  const f = fixture(); let calls = 0
  f.deps.fetchGraph = async () => { if (++calls === 1) throw new Error('service unavailable'); return sample() }
  const client = createMindmapClient(f.deps)
  await assert.rejects(client.load(7), /unavailable/)
  assert.equal((await client.load(7)).nodes.length, 5)
  assert.equal(calls, 2)
})

it('keeps a late pre-refresh response from replacing the explicitly refreshed graph', async () => {
  const f = fixture(); let calls = 0, release!: (value: MindmapData) => void, started!: () => void
  const ready = new Promise<void>(resolve => { started = resolve })
  f.deps.fetchGraph = () => {
    if (++calls === 1) { started(); return new Promise(resolve => { release = resolve }) }
    return Promise.resolve({ ...sample(), coverage: { ...sample().coverage, matchedArticles: 10 } })
  }
  const client = createMindmapClient(f.deps), pending = client.load(7)
  await ready
  const fresh = await client.load(7, true)
  release(sample())
  await assert.rejects(pending, /계정|변경/)
  assert.equal(fresh.coverage.matchedArticles, 10)
  assert.equal((await client.load(7)).coverage.matchedArticles, 10)
})
