import type { D3ForceLayout, Graph, GraphData, GraphOptions, NodeData } from '@antv/g6'
import type { MindmapEdge, MindmapNode } from './types'

export const NODE_COLORS = { stock: '#d8b477', keyword: '#91b5a1', person: '#c1a0cf', issue: '#8faac4', event: '#d89179' }
export type MindmapGraph = Pick<Graph, 'on' | 'setData' | 'setSize' | 'render' | 'setElementState' | 'fitView' | 'zoomBy' | 'zoomTo' | 'getZoom' | 'focusElement' | 'destroy'>
type Factory = (options: GraphOptions) => MindmapGraph
interface Options {
  width?: number
  height?: number
  reducedMotion?: boolean
  load?: () => Promise<Factory>
  onSelect?: (id: string) => void
  onClear?: () => void
  onError?: (error: Error) => void
  onReady?: () => void
}

const weightOf = (weight: number) => Number.isFinite(weight) ? Math.max(0, Math.min(1, weight)) : 0
export const isRoot = (node: MindmapNode) => node.type === 'stock' && node.subscribed
export function nodeDiameter(weight: number, root: boolean): number {
  return root ? 76 + 28 * Math.sqrt(weightOf(weight)) : 12 + 24 * weightOf(weight)
}

/** Stable anchors depend on held-stock identity, never on noisy keyword frequency. */
export function toGraphData(nodes: MindmapNode[], edges: MindmapEdge[], width = 420, height = 540): GraphData {
  const roots = nodes.filter(isRoot).sort((a, b) => a.id.localeCompare(b.id))
  const satelliteWeights = nodes.filter(n => !isRoot(n)).map(n => weightOf(n.weight))
  const low = Math.min(...satelliteWeights), high = Math.max(...satelliteWeights)
  const visualWeight = (n: MindmapNode) => !isRoot(n) && high > low
    ? (weightOf(n.weight) - low) / (high - low) : weightOf(n.weight)
  const columns = roots.length <= 1 ? 1 : width >= 600 ? Math.min(3, Math.ceil(Math.sqrt(roots.length)))
    : roots.length >= 3 || width >= 360 ? 2 : 1
  const rows = Math.ceil(roots.length / columns)
  const columnGap = Math.min(230, Math.max(128, width - 144))
  const rowGap = Math.min(180, Math.max(128, (height - 128) / Math.max(1, rows - 1)))
  const anchors = new Map(roots.map((n, i) => {
    const row = Math.floor(i / columns), rowCount = Math.min(columns, roots.length - row * columns)
    return [n.id, {
      x: width / 2 + ((i % columns) - (rowCount - 1) / 2) * columnGap,
      y: height / 2 + (row - (rows - 1) / 2) * rowGap,
    }]
  }))
  const ids = new Set(nodes.map(n => n.id))
  const validEdges = edges.filter(e => ids.has(e.source) && ids.has(e.target) && e.source !== e.target)
  const adjacency = new Map(nodes.map(n => [n.id, new Set<string>()]))
  for (const e of validEdges) { adjacency.get(e.source)!.add(e.target); adjacency.get(e.target)!.add(e.source) }
  const homes = new Map<string, { x: number; y: number }>()
  const distances = new Map<string, Map<string, number>>()
  for (const root of roots) {
    const seen = new Map([[root.id, 0]]), visit = [root.id]
    for (const id of visit) for (const next of adjacency.get(id) ?? []) {
      if (seen.has(next) || (anchors.has(next) && next !== root.id)) continue
      seen.set(next, seen.get(id)! + 1); visit.push(next)
    }
    distances.set(root.id, seen)
  }
  for (const node of nodes) {
    const linked = roots.map(root => ({ ...anchors.get(root.id)!, distance: distances.get(root.id)?.get(node.id) ?? Infinity }))
    const nearest = Math.min(...linked.map(p => p.distance))
    const connected = linked.filter(p => Number.isFinite(p.distance) && p.distance <= nearest + 1)
    const influence = connected.reduce((sum, p) => sum + 1 / Math.max(1, p.distance) ** 2, 0)
    homes.set(node.id, anchors.get(node.id) ?? (connected.length ? {
      x: connected.reduce((sum, p) => sum + p.x / Math.max(1, p.distance) ** 2, 0) / influence,
      y: connected.reduce((sum, p) => sum + p.y / Math.max(1, p.distance) ** 2, 0) / influence,
    } : { x: width / 2, y: height / 2 }))
  }
  return {
    nodes: nodes.map((node, i) => {
      const root = isRoot(node), weight = visualWeight(node), size = nodeDiameter(weight, root), anchor = anchors.get(node.id), home = homes.get(node.id)!
      const angle = i * 2.399963
      return { id: node.id, data: { ...node, root, anchor, home, diameter: size }, style: {
        x: anchor?.x ?? home.x + Math.cos(angle) * 110, y: anchor?.y ?? home.y + Math.sin(angle) * 110,
        size, fill: NODE_COLORS[node.type], fillOpacity: root ? 1 : .87,
        stroke: root ? '#f5dcae' : '#211b19', lineWidth: root ? 2 : 1,
        halo: root, haloFill: NODE_COLORS.stock, haloFillOpacity: .12, haloLineWidth: 12,
        labelText: node.label, labelPlacement: root ? 'center' : 'bottom', labelOffsetY: root ? 0 : 6,
        labelFill: root ? '#30251a' : '#eadfd3', labelFontSize: root ? 16 : 11 + 5 * weight,
        labelFontWeight: root ? 750 : 500, labelFontFamily: 'Pretendard, sans-serif',
        labelWordWrap: true, labelMaxWidth: root ? size - 14 : 132, labelMaxLines: 2,
        labelTextOverflow: 'ellipsis', labelBackground: !root, labelBackgroundFill: '#211b19',
        labelBackgroundFillOpacity: .88, labelPadding: root ? 0 : [2, 4], cursor: 'pointer',
      } }
    }),
    edges: validEdges.map(edge => ({ id: edge.id, source: edge.source, target: edge.target,
      style: { stroke: '#b6a28d', opacity: .28, lineWidth: .65 + .3 * Math.sqrt(weightOf(edge.weight)) } })),
  }
}

export async function anchoredPositions(data: GraphData, Force: typeof D3ForceLayout): Promise<GraphData> {
  if (!data.nodes?.length) return data
  const layout = new Force({
    node: (datum: unknown) => {
      const n = datum as NodeData, anchor = n.data?.anchor as { x: number; y: number } | undefined
      const home = n.data?.home as { x: number; y: number }
      return { id: n.id, x: n.style?.x, y: n.style?.y, fx: anchor?.x, fy: anchor?.y,
        homeX: home.x, homeY: home.y, size: n.data?.diameter }
    },
    edge: (datum: unknown) => datum,
    center: false, preventOverlap: true, nodeSpacing: 26,
    nodeSize: (n: { size?: number }) => n.size ?? 20,
    nodeStrength: -180, linkDistance: 115, edgeStrength: .18,
    x: { x: n => Number(n.homeX), strength: .08 },
    y: { y: n => Number(n.homeY), strength: .08 },
  })
  // This is the same finite, non-animated execute/stop/tick path as G6's own
  // layout controller. No simulation continues after the positions are read.
  let failure: unknown
  void layout.execute(data as Parameters<typeof layout.execute>[0]).catch(error => { failure = error })
  await Promise.resolve()
  try {
    if (failure) throw failure
    layout.stop().tick(160)
    const positions = new Map<string, { x?: number; y?: number }>()
    layout.forEachNode(n => { positions.set(String(n.id), { x: n.x, y: n.y }) })
    return { ...data, nodes: data.nodes?.map(n => ({ ...n, style: { ...n.style, ...positions.get(n.id) } })) }
  } finally { layout.destroy() }
}

let factoryPromise: Promise<Factory> | undefined
function loadG6(): Promise<Factory> {
  return factoryPromise ??= import('@antv/g6').then(({ Graph, BaseLayout, D3ForceLayout, register, ExtensionCategory }) => {
    // G6's default adapter discards custom fixed-node attributes; map them explicitly.
    class AnchoredForce extends BaseLayout {
      id = 'lattae-anchored-force'
      execute(data: GraphData): Promise<GraphData> { return anchoredPositions(data, D3ForceLayout) }
    }
    register(ExtensionCategory.LAYOUT, 'lattae-anchored-force', AnchoredForce)
    return (options: GraphOptions) => new Graph(options)
  }).catch(error => { factoryPromise = undefined; throw error })
}

/** One queue owns every async G6 operation, including final disposal. */
export function createMindmapRenderer(container: HTMLElement, options: Options = {}) {
  let graph: MindmapGraph | undefined, disposed = false, revision = 0, fitted = false
  let width = options.width ?? 420, height = options.height ?? 540
  let selected: string | null = null, current: GraphData = { nodes: [], edges: [] }
  let queue = Promise.resolve()
  function enqueue(task: () => Promise<void>, version = revision) {
    queue = queue.then(async () => { if (!disposed) await task() }).catch(error => {
      if (!disposed && version === revision) options.onError?.(error instanceof Error ? error : new Error(String(error)))
    })
    return queue
  }
  async function selection() {
    if (!graph) return
    const related = new Set([selected])
    for (const e of current.edges ?? []) if (e.source === selected || e.target === selected) { related.add(e.source); related.add(e.target) }
    const states: Record<string, string[]> = {}
    for (const n of current.nodes ?? []) states[n.id] = selected ? n.id === selected ? ['selected'] : related.has(n.id) ? [] : ['muted'] : []
    for (const e of current.edges ?? []) states[e.id!] = selected && e.source !== selected && e.target !== selected ? ['muted'] : []
    await graph.setElementState(states, false)
  }
  return {
    update(nodes: MindmapNode[], edges: MindmapEdge[]) {
      const version = ++revision, next = toGraphData(nodes, edges, width, height)
      return enqueue(async () => {
        if (version !== revision) return
        if (!graph) {
          if (!nodes.length) return
          const factory = await (options.load ?? loadG6)()
          if (disposed || version !== revision) return
          graph = factory({ container, width, height, background: '#211b19', animation: false, padding: 36,
            zoomRange: [.3, 3], layout: { type: 'lattae-anchored-force', animation: false },
            node: { type: 'circle', state: { selected: { lineWidth: 3, stroke: '#fff6df', halo: true, haloLineWidth: 14, haloFillOpacity: .22 }, muted: { opacity: .32 } } },
            edge: { type: 'line', state: { muted: { opacity: .06 } } },
            behaviors: [{ type: 'auto-adapt-label', padding: 4, sortNode: (a: NodeData, b: NodeData) => {
              const rank = (n: NodeData) => (n.data?.root ? 10000 : 0) + (n.id === selected ? 1000 : 0) + Number(n.data?.weight ?? 0)
              return rank(a) === rank(b) ? 0 : rank(a) > rank(b) ? -1 : 1
            } }, 'drag-canvas', { type: 'drag-element', animation: false },
              { type: 'zoom-canvas', key: 'wheel-zoom', animation: false },
              { type: 'zoom-canvas', key: 'pinch-zoom', trigger: ['pinch'], animation: false }],
          })
          graph.on('node:click', event => {
            const target = 'target' in event ? event.target : undefined
            if (target && 'id' in target) options.onSelect?.(String(target.id))
          })
          graph.on('canvas:click', () => options.onClear?.())
        }
        graph.setData(next)
        await graph.render()
        if (disposed || version !== revision) return
        current = next
        if (!fitted && nodes.length) {
          await graph.fitView(undefined, false)
          if (disposed || version !== revision) return
          const zoom = graph.getZoom()
          const initialZoom = Math.max(.9, Math.min(1, zoom))
          if (initialZoom !== zoom) await graph.zoomTo(initialZoom, false)
          if (zoom < .9) {
            const roots = nodes.filter(isRoot).sort((a, b) => a.id.localeCompare(b.id))
            if (roots.length && !disposed) await graph.focusElement(roots.length <= 4 ? roots.map(n => n.id) : roots[0]!.id, false)
          }
          fitted = true
        }
        if (!disposed) { await selection(); options.onReady?.() }
      }, version)
    },
    select(id: string | null) {
      selected = id
      return enqueue(async () => {
        await selection()
        if (id && graph && current.nodes?.some(n => n.id === id) && !disposed) {
          const node = current.nodes.find(n => n.id === id)
          if (node?.data?.root && graph.getZoom() < .9) await graph.zoomTo(.9, false)
          if (!disposed) await graph.focusElement(id, false)
        }
      })
    },
    resize(w: number, h: number) {
      if (!(w > 0 && h > 0)) return queue
      width = Math.round(w); height = Math.round(h)
      return enqueue(async () => { graph?.setSize(width, height) })
    },
    fit: () => enqueue(async () => { await graph?.fitView(undefined, false) }),
    zoomIn: () => enqueue(async () => { await graph?.zoomBy(1.25, false) }),
    zoomOut: () => enqueue(async () => { await graph?.zoomBy(.8, false) }),
    destroy() {
      disposed = true; revision++
      return queue.then(() => { graph?.destroy(); graph = undefined })
    },
  }
}
