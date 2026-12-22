import type { CauseType, MoveScope } from '@/types'

export function formatPrice(value: number): string {
  return `${value.toLocaleString('ko-KR')}원`
}

export function formatPct(value: number): string {
  const abs = Math.abs(value).toFixed(1)
  if (value > 0) return `+${abs}%`
  if (value < 0) return `-${abs}%`
  return '0.0%'
}

export function changeDirection(value: number): 'up' | 'down' | 'flat' {
  if (value > 0) return 'up'
  if (value < 0) return 'down'
  return 'flat'
}

export function spokenChange(value: number): string {
  const abs = Math.abs(value).toFixed(1)
  if (value > 0) return `상승 ${abs}%`
  if (value < 0) return `하락 ${abs}%`
  return '보합 0.0%'
}

export function causeLabel(cause: CauseType): string {
  const labels: Record<CauseType, string> = {
    earnings: '실적',
    contract: '공급계약',
    offering: '증자',
    policy: '정책',
    theme: '테마',
    market: '시장 전체',
    stock: '종목 고유',
    unknown: '최근접 추론',
  }
  return labels[cause]
}

export function scopeLabel(scope: MoveScope): string {
  const labels: Record<MoveScope, string> = {
    market: '시장 전체',
    theme: '테마 동반',
    stock: '종목 고유',
  }
  return labels[scope]
}

/** 발행 시각. 업종 흐름 · 수급처럼 문서가 아닌 근거는 시각이 없다. 그때는 빈 문자열이다(예외를 내면 화면 전체가 비어 버린다). */
export function formatWhen(iso: string | null | undefined): string {
  const at = iso ? new Date(iso) : null
  if (!at || Number.isNaN(at.getTime())) return ''
  return new Intl.DateTimeFormat('ko-KR', {
    month: 'numeric',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
    timeZone: 'Asia/Seoul',
  }).format(at)
}

// 설명이 아직 도착하지 않았을 때만 보인다(서버는 급변마다 최근접 추론을 만든다, ADR 0044)
export const UNKNOWN_LINE = '시장 · 업종 흐름과 관련 자료로 이유를 추론하고 있습니다.'

export const STAGE_LABEL = { nearest: '최근접 추론', final: '최종 추론' } as const

/** 설명의 단계. 서버가 준 값이 없으면(예전 기록) 원인 유형으로 정한다. */
export function stageOf(move: { stage?: 'nearest' | 'final'; causeType: CauseType }): 'nearest' | 'final' {
  return move.stage ?? (move.causeType === 'unknown' ? 'nearest' : 'final')
}
