import { isLiveMoveId, toMoveView, type AlertMove } from './live.ts'
import type { MoveView } from '../types.ts'

export function createLiveMoveClient(baseUrl: string, fetcher: (url: string) => Promise<{ status: number; ok: boolean; json(): Promise<unknown> }>) {
  return async (id: string, weightOf: (code: string) => number | null): Promise<MoveView | null> => {
    if (!isLiveMoveId(id)) return null
    const response = await fetcher(`${baseUrl.replace(/\/$/, '')}/v1/moves/${encodeURIComponent(id)}`)
    if (response.status === 404) return null
    if (!response.ok) throw new Error(`fetchLiveMove ${response.status}`)
    const move = await response.json() as AlertMove
    const source = move.source?.toLowerCase(), provenance = move.provenance?.toLowerCase()
    if (move.simulated === true || source === 'mock' || source === 'sim' || provenance === 'mock' || provenance === 'sim') return null
    return toMoveView(move, weightOf(move.code))
  }
}
