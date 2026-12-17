import type { Source, SourceRole } from '@/types'

const ROLE_ORDER: Record<SourceRole, number> = { primary: 0, supporting: 1, context: 2 }

export const ROLE_LABEL: Record<SourceRole, string> = {
  primary: '핵심 근거',
  supporting: '보조 근거',
  context: '배경',
}

/** 중요도 순: 역할(핵심 → 보조 → 배경), 같은 역할 안에서는 importance가 높은 순, 같으면 먼저 나온 순. */
export function byImportance(sources: Source[]): Source[] {
  return [...sources].sort(
    (a, b) =>
      ROLE_ORDER[a.role] - ROLE_ORDER[b.role] ||
      b.importance - a.importance ||
      a.publishedAt.localeCompare(b.publishedAt),
  )
}
