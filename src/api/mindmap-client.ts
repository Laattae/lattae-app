import { createQueryCache } from './query-cache.ts'
import { validateMindmap } from '../mindmap/model.ts'
import type { MindmapDays } from '../mindmap/types.ts'

interface Dependencies {
  enabled: boolean
  currentUser: () => Promise<{ uid: string } | null>
  fetchGraph: (days: MindmapDays, expectedUid: string) => Promise<unknown>
  now?: () => number
}

export function createMindmapClient(deps: Dependencies) {
  const cache = createQueryCache({ now: deps.now })
  let owner: string | null | undefined, revision = 0
  function clear() { cache.clear(); revision++ }
  async function assertOwner(uid: string, started: number) {
    if ((await deps.currentUser())?.uid !== uid || started !== revision) {
      if (started === revision) clear()
      throw new Error('계정 또는 조회 상태가 변경되었습니다. 다시 시도해 주세요.')
    }
  }
  return {
    clear,
    async load(days: MindmapDays, fresh = false) {
      if (!deps.enabled) throw new Error('뉴스 연결 조회가 아직 연결되지 않았습니다.')
      if (days !== 7 && days !== 30) throw new Error('조회 기간이 올바르지 않습니다.')
      const uid = (await deps.currentUser())?.uid ?? null
      if (uid !== owner) { clear(); owner = uid }
      if (!uid) throw new Error('로그인이 필요합니다.')
      if (fresh) clear()
      const started = revision
      const graph = await cache.get(JSON.stringify([uid, days]), async () => {
        await assertOwner(uid, started)
        const response = await deps.fetchGraph(days, uid)
        await assertOwner(uid, started)
        return validateMindmap(response, days)
      }, 60_000)
      await assertOwner(uid, started)
      return graph
    },
  }
}
