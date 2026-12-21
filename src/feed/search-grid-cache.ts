/** 검색(피드) 화면 그리드 캐시 한 벌. 화면을 떠나도 모듈에 남는다. */
import type { getFeedContext } from '@/api/feed'
import type { RankingContext } from '@/feed/session'
import type { FeedVideo, RankedVideo } from '@/feed/types'
import { createGridCache } from './grid-cache'

export interface ExploreItem { key: string; name: string; video: FeedVideo; row: RankedVideo; to: string; search: string }

export interface GridState {
  context: Awaited<ReturnType<typeof getFeedContext>>
  ranking: RankingContext
  items: ExploreItem[]
  warnings: string[]
  /** 추천 실행 기록을 붙인 행. 다시 들어와도 같은 실행으로 이어서 기록한다 */
  slates: Map<string, RankedVideo>
}

export const gridCache = createGridCache<GridState>()
