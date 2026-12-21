export type CauseType =
  | 'earnings'
  | 'contract'
  | 'offering'
  | 'policy'
  | 'theme'
  | 'market'
  | 'stock'
  | 'unknown'

export type MoveScope = 'market' | 'theme' | 'stock'

export interface Stock {
  code: string
  name: string
  aliases: string[]
  keywords: string[]
  sector: string
  /** 종목 마스터의 알림 감시 여부. false면 급변 알림을 받을 수 없다. */
  alertMonitored?: boolean
}

export interface Quote {
  code: string
  close: number
  changePct: number
  history: number[]
}

/** 급변 알림 기준의 기본값(전일 대비 |등락률| %). lattae-api Portfolio.DEFAULT_ALERT_PCT와 같다. */
export const DEFAULT_ALERT_PCT = 7

/** 급변 알림 구독. thresholds에 없는 종목은 기본 기준(DEFAULT_ALERT_PCT)이다. */
export interface AlertTargets {
  codes: string[]
  thresholds: Record<string, number>
}

export interface Holding {
  code: string
  weight: number
  /** 이 종목의 급변 알림 기준(전일 대비 |등락률| %). 1~30, 0.5 단위. */
  alertPct: number
}

export interface Portfolio {
  holdings: Holding[]
  keywords: string[]
  notificationsEnabled: boolean
}

/** 근거의 역할. primary: 원인으로 고른 공시·기사, supporting: 같은 내용을 뒷받침, context: 배경(시장·업종 흐름). */
export type SourceRole = 'primary' | 'supporting' | 'context'

export interface Source {
  id: string
  title: string
  publisher: string
  publishedAt: string
  url: string
  role: SourceRole
  /** 관련도 0~1(화면은 %). 서버가 규칙으로 정한 값만 쓰고, 없으면(예전 기록) null이라 표시하지 않는다. */
  importance: number | null
  /** 이 근거가 원인과 어떻게 이어지는지 한 줄. */
  reason?: string
}

export interface Move {
  id: string
  code: string
  reelId: string
  changePct: number
  close: number | null
  scope: MoveScope | null
  causeType: CauseType
  summary: string | null
  /** 원인을 구체적으로 풀어 쓴 문장들. 무엇이 나왔는지, 숫자, 시점, 시장·업종과 비교. */
  details: string[]
  sources: Source[]
  relatedCodes: string[]
  asOfLabel: string
}

export interface MoveView extends Move {
  name: string
  weight: number | null
  related: { code: string; name: string; changePct: number; moveId: string | null }[]
  vote: 'up' | 'down' | null
  /** 현재 화면은 실제 설명(live)만 사용한다. mock 값은 과거 평가 기록의 호환용이다. */
  provenance?: 'live' | 'mock'
  /** 지금 보이는 설명의 실행 기록 id(lattae-alert ExplanationRun). live만 있다. */
  explanationRunId?: string | null
  explainVersion?: number
  generator?: string | null
  /** 원인 단계(ADR 0044). 직접 자료로 확인된 설명(CONFIRMED)만 최종 추론, 나머지는 최근접 추론. 없으면 원인 유형으로 정한다. */
  stage?: InferenceStage
}

export type InferenceStage = 'nearest' | 'final'

export interface Tile {
  code: string
  name: string
  changePct: number
  close: number
  weight: number | null
  interest: boolean
}

export interface CatalogHit {
  code: string
  name: string
  changePct: number
  close: number
  moveId: string | null
}

export type ReelCardType = 'move' | 'filing' | 'related' | 'term' | 'article'

export interface ReelCard {
  id: string
  type: ReelCardType
  kicker: string
  title: string
  lines: string[]
  article?: {
    title: string
    publisher: string
    publishedAt: string
    url: string
  }
  related?: { name: string; changePct: number; history: number[] }[]
  liked: boolean
  saved: boolean
}

export interface Reel {
  id: string
  title: string
  moveId: string
  cards: ReelCard[]
}

export interface AlertItem {
  id: string
  moveId: string
  code: string
  name: string
  receivedAt: string
  updatedAt: string | null
  status: 'unknown' | 'confirmed'
  earlierStatus: 'unknown' | null
  text: string
}

export type ReelEvent =
  | { type: 'like'; cardId: string; on: boolean }
  | { type: 'save'; cardId: string; on: boolean }
  | { type: 'skip'; cardId: string }
  | { type: 'view'; cardId: string; ms: number }
