export const NODE_TYPES = ['stock', 'keyword', 'person', 'issue', 'event'] as const
export type MindmapNodeType = typeof NODE_TYPES[number]
export type MindmapDays = 7 | 30

export interface MindmapNode {
  id: string
  label: string
  type: MindmapNodeType
  weight: number
  articleCount: number
  stockCode: string | null
  subscribed: boolean
  evidenceIds: string[]
}

export interface MindmapEdge {
  id: string
  source: string
  target: string
  weight: number
  evidenceIds: string[]
}

export interface MindmapEvidence {
  id: string
  title: string
  url: string
  source: string
  publishedAt: string | null
  snippet: string
}

export interface MindmapData {
  nodes: MindmapNode[]
  edges: MindmapEdge[]
  evidence: MindmapEvidence[]
  days: MindmapDays
  generatedAt: string
  coverage: { matchedArticles: number; truncated: boolean; method: string }
  warnings?: string[]
}
