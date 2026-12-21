import { NODE_TYPES, type MindmapData, type MindmapDays, type MindmapNodeType } from './types.ts'

type Row = Record<string, unknown>
const object = (x: unknown): x is Row => !!x && typeof x === 'object' && !Array.isArray(x)
const text = (x: unknown, max = 200): x is string => typeof x === 'string' && x.trim().length > 0 && x.length <= max
const count = (x: unknown): x is number => Number.isSafeInteger(x) && (x as number) >= 0
const weight = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x) && x >= 0 && x <= 1
const time = (x: unknown): x is string => text(x, 64) && Number.isFinite(Date.parse(x))
function rows(x: unknown, max: number): Row[] {
  if (!Array.isArray(x) || x.length > max || x.some(row => !object(row))) throw new Error('뉴스 연결 응답 형식이 올바르지 않습니다.')
  const ids = new Set<string>()
  for (const row of x) {
    if (!text(row.id) || ids.has(row.id)) throw new Error('뉴스 연결 응답의 식별자가 올바르지 않습니다.')
    ids.add(row.id)
  }
  return x as Row[]
}
function safeUrl(value: unknown): boolean {
  if (!text(value, 2048)) return false
  try { const url = new URL(value); return ['https:', 'http:'].includes(url.protocol) && !url.username && !url.password } catch { return false }
}

/** Validate references as well as shapes before any labels or links reach the graph. */
export function validateMindmap(value: unknown, days: MindmapDays): MindmapData {
  const fail = () => { throw new Error('뉴스 연결 응답 형식 또는 기사 근거가 올바르지 않습니다.') }
  if (!object(value) || value.days !== days || !time(value.generatedAt) || !object(value.coverage)) return fail()
  if (!count(value.coverage.matchedArticles) || typeof value.coverage.truncated !== 'boolean' || !text(value.coverage.method, 80)) return fail()
  if (value.warnings !== undefined && (!Array.isArray(value.warnings) || value.warnings.length > 20 || value.warnings.some(x => !text(x, 500)))) return fail()
  const evidence = rows(value.evidence, 200), nodes = rows(value.nodes, 160), edges = rows(value.edges, 800)
  const evidenceIds = new Set(evidence.map(e => e.id))
  const proof = (ids: unknown): ids is string[] => Array.isArray(ids) && ids.length <= 200 && new Set(ids).size === ids.length && ids.every(id => typeof id === 'string' && evidenceIds.has(id))
  for (const e of evidence) if (!text(e.title, 1000) || !safeUrl(e.url) || !text(e.source, 200) || !(e.publishedAt === null || time(e.publishedAt)) || typeof e.snippet !== 'string' || e.snippet.length > 160) return fail()
  for (const n of nodes) {
    if (!text(n.label, 160) || !NODE_TYPES.includes(n.type as MindmapNodeType) || !weight(n.weight) || !count(n.articleCount) || typeof n.subscribed !== 'boolean' || !proof(n.evidenceIds)) return fail()
    if (n.type === 'stock' ? typeof n.stockCode !== 'string' || !/^[0-9A-Z]{6}$/.test(n.stockCode) : n.stockCode !== null || n.subscribed) return fail()
    if (!n.subscribed && !n.evidenceIds.length) return fail()
  }
  const byId = new Map(nodes.map(n => [n.id, n]))
  for (const e of edges) {
    const source = byId.get(e.source), target = byId.get(e.target)
    if (!source || !target || e.source === e.target || !weight(e.weight) || !proof(e.evidenceIds) || !e.evidenceIds.length) return fail()
    if (!e.evidenceIds.every(id => (source.evidenceIds as string[]).includes(id) && (target.evidenceIds as string[]).includes(id))) return fail()
  }
  if (nodes.some(n => !n.subscribed && !edges.some(e => e.source === n.id || e.target === n.id))) return fail()
  return value as unknown as MindmapData
}

const normalized = (text: string) => text.normalize('NFKC').toLocaleLowerCase().replace(/\s+/g, '')
export interface MindmapFilters { types?: MindmapNodeType[]; minWeight?: number; query?: string; stockCode?: string }

/** Held stocks are always the anchors; filters only narrow their satellites. */
export function filterMindmap(graph: MindmapData, filters: MindmapFilters = {}): MindmapData {
  const roots = graph.nodes.filter(n => n.subscribed && (!filters.stockCode || n.stockCode === filters.stockCode))
  const rootIds = new Set(roots.map(n => n.id))
  const adjacent = new Set(graph.edges.flatMap(e => rootIds.has(e.source) ? [e.target] : rootIds.has(e.target) ? [e.source] : []))
  const query = normalized(filters.query ?? '')
  const matchingRoots = new Set(roots.filter(n => query && normalized(`${n.label} ${n.stockCode}`).includes(query)).map(n => n.id))
  const rootMatches = new Set(graph.edges.flatMap(e => matchingRoots.has(e.source) ? [e.target] : matchingRoots.has(e.target) ? [e.source] : []))
  const nodes = graph.nodes.filter(n => rootIds.has(n.id) || adjacent.has(n.id)
    && (!filters.types || filters.types.includes(n.type)) && n.weight >= (filters.minWeight ?? 0)
    && (!query || rootMatches.has(n.id) || normalized(`${n.label} ${n.stockCode ?? ''}`).includes(query)))
  const ids = new Set(nodes.map(n => n.id))
  return { ...graph, nodes, edges: graph.edges.filter(e => ids.has(e.source) && ids.has(e.target)) }
}

export function nodeEvidence(graph: MindmapData, id: string) {
  const ids = new Set(graph.nodes.find(n => n.id === id)?.evidenceIds ?? [])
  return graph.evidence.filter(e => ids.has(e.id)).sort((a, b) => (b.publishedAt ? Date.parse(b.publishedAt) : 0) - (a.publishedAt ? Date.parse(a.publishedAt) : 0))
}

export function connectedNodes(graph: MindmapData, id: string) {
  const ids = new Set(graph.edges.flatMap(e => e.source === id ? [e.target] : e.target === id ? [e.source] : []))
  return graph.nodes.filter(n => ids.has(n.id))
}
