import { test } from 'node:test'
import assert from 'node:assert/strict'
import type { MindmapNode } from '../src/mindmap/types.ts'
import { anchoredPositions, createMindmapRenderer, nodeDiameter, toGraphData, type MindmapGraph } from '../src/mindmap/renderer.ts'

const node = (id = 'stock:005930', weight = .25): MindmapNode => ({ id, weight, label: '삼성전자', type: 'stock',
  articleCount: 4, stockCode: '005930', subscribed: true, evidenceIds: ['a'] })
function fakeGraph() {
  const calls: string[] = []
  let finish: (() => void) | undefined
  let hold = false
  const graph = {
    on: () => {}, setData: () => calls.push('data'), setSize: () => calls.push('size'),
    render: async () => { calls.push('render'); if (hold) await new Promise<void>(r => { finish = r }) },
    setElementState: async () => {}, fitView: async () => { calls.push('fit') },
    getZoom: () => 1, zoomTo: async () => {}, focusElement: async () => {},
    zoomBy: async () => {}, destroy: () => calls.push('destroy'),
  } as unknown as MindmapGraph
  return { graph, calls, hold: () => { hold = true }, finish: () => { hold = false; finish?.() } }
}

test('satellite sizes have stronger linear contrast while roots stay dominant', () => {
  assert.deepEqual([0, .25, 1].map(w => nodeDiameter(w, true)), [76, 90, 104])
  assert.deepEqual([0, .25, 1].map(w => nodeDiameter(w, false)), [12, 18, 36])
  assert.equal(nodeDiameter(1, false) - nodeDiameter(.25, false), 3 * (nodeDiameter(.25, false) - nodeDiameter(0, false)))
  for (const value of [NaN, Infinity, -10, 1e9]) assert.ok(Number.isFinite(nodeDiameter(value, true)))
  const data = toGraphData([node()], [{ id: 'bad', source: node().id, target: 'missing', weight: 2, evidenceIds: [] }])
  assert.equal(data.edges?.length, 0)
  assert.equal(data.nodes?.[0]?.style?.labelText, '삼성전자')
})

test('actual keyword circle and label sizes both reflect importance without inventing unequal ranks', () => {
  const keywords = [.1, .5, .9, .5].map((weight, index) => ({ ...node(`keyword:${index}`, weight),
    label: `키워드${index}`, type: 'keyword' as const, stockCode: null, subscribed: false }))
  const data = toGraphData([node(), ...keywords], [])
  const styles = data.nodes!.slice(1).map(n => n.style!)
  assert.ok(Number(styles[2]!.size) - Number(styles[0]!.size) >= 18)
  assert.ok(Number(styles[2]!.labelFontSize) - Number(styles[0]!.labelFontSize) >= 4)
  assert.equal(styles[1]!.size, styles[3]!.size)
  assert.equal(styles[1]!.labelFontSize, styles[3]!.labelFontSize)
  assert.ok(Number(data.nodes![0]!.style!.size) > Number(styles[2]!.size) * 2)
})

test('closely clustered keyword weights use the visual range separately from held stocks', () => {
  const keywords = [.41, .43, .45].map((weight, index) => ({ ...node(`keyword:close-${index}`, weight),
    type: 'keyword' as const, stockCode: null, subscribed: false }))
  const styles = toGraphData([node('stock:005930', 1), ...keywords], []).nodes!.slice(1).map(n => n.style!)
  assert.equal(styles[0]!.size, 12)
  assert.equal(styles[2]!.size, 36)
  assert.equal(styles[0]!.labelFontSize, 11)
  assert.equal(styles[2]!.labelFontSize, 16)
})

test('held roots dominate every satellite and anchors are stable when keyword counts change', () => {
  assert.ok(nodeDiameter(0, true) > nodeDiameter(1, false) * 2)
  const held = node('stock:005930', 0), satellite = { ...node('keyword:HBM', 1), type: 'keyword' as const, subscribed: false }
  const first = toGraphData([held, satellite], [], 320, 540)
  const second = toGraphData([satellite, held], [], 320, 540)
  assert.deepEqual(first.nodes?.find(n => n.id === held.id)?.data?.anchor, second.nodes?.find(n => n.id === held.id)?.data?.anchor)
  assert.equal(first.nodes?.find(n => n.id === held.id)?.style?.labelPlacement, 'center')
})

test('three held roots form a centered triangle inside short 320px and 420px mobile canvases', () => {
  const roots = ['stock:000660', 'stock:005930', 'stock:035420'].map(id => node(id, 1))
  for (const width of [320, 420]) {
    const data = toGraphData(roots, [], width, 250)
    const points = data.nodes!.map(n => ({ x: Number(n.style!.x), y: Number(n.style!.y), r: Number(n.style!.size) / 2 }))
    assert.equal(points[0]!.y, points[1]!.y)
    assert.equal(points[2]!.x, width / 2)
    assert.ok(points[2]!.y > points[0]!.y)
    for (const p of points) {
      assert.ok(p.x - p.r >= 0 && p.x + p.r <= width)
      assert.ok(p.y - p.r >= 0 && p.y + p.r <= 250)
    }
  }
})

test('installed D3 force keeps actual held-stock anchors fixed and computes finite satellite positions', async () => {
  const { D3ForceLayout } = await import('@antv/layout')
  const data = toGraphData([node(), { ...node('keyword:HBM'), type: 'keyword', subscribed: false }],
    [{ id: 'e1', source: node().id, target: 'keyword:HBM', weight: 4, evidenceIds: [] }], 320, 540)
  const result = await anchoredPositions(data, D3ForceLayout)
  assert.equal(result.nodes?.[0]?.style?.x, 160)
  assert.equal(result.nodes?.[0]?.style?.y, 270)
  for (const n of result.nodes ?? []) {
    assert.ok(Number.isFinite(n.style?.x))
    assert.ok(Number.isFinite(n.style?.y))
  }
})

test('empty graphs never load G6; later rendering fits once and retains user viewport on update', async () => {
  const f = fakeGraph(); let loaded = 0
  const renderer = createMindmapRenderer({} as HTMLElement, { load: async () => { loaded++; return () => f.graph } })
  await renderer.update([], [])
  assert.equal(loaded, 0)
  await renderer.update([node()], [])
  await renderer.update([node('stock:000660')], [])
  assert.equal(loaded, 1)
  assert.equal(f.calls.filter(c => c === 'fit').length, 1)
  await renderer.destroy()
})

test('updates and destruction wait for an in-flight render without writing into a destroyed graph', async () => {
  const f = fakeGraph()
  const renderer = createMindmapRenderer({} as HTMLElement, { load: async () => () => f.graph })
  await renderer.update([node()], [])
  f.hold()
  const pending = renderer.update([node('stock:000660')], [])
  await new Promise(r => setTimeout(r, 0))
  const latest = renderer.update([node('stock:035420')], [])
  const disposal = renderer.destroy()
  assert.notEqual(f.calls.at(-1), 'destroy')
  f.finish()
  await Promise.all([pending, latest, disposal])
  assert.equal(f.calls.at(-1), 'destroy')
  assert.equal(f.calls.filter(c => c === 'data').length, 2)
})

test('unmount during lazy import does not construct a graph and render failures are visible', async () => {
  let finish!: (factory: () => MindmapGraph) => void
  let constructed = false
  const renderer = createMindmapRenderer({} as HTMLElement, { load: () => new Promise(r => { finish = r }) })
  const pending = renderer.update([node()], [])
  await new Promise(r => setTimeout(r, 0))
  const disposal = renderer.destroy()
  finish(() => { constructed = true; return fakeGraph().graph })
  await Promise.all([pending, disposal])
  assert.equal(constructed, false)
  const errors: string[] = []
  const broken = fakeGraph().graph
  broken.render = async () => { throw new Error('canvas unavailable') }
  const failed = createMindmapRenderer({} as HTMLElement, { load: async () => () => broken, onError: e => errors.push(e.message) })
  await failed.update([node()], [])
  assert.deepEqual(errors, ['canvas unavailable'])
  await failed.destroy()
})
