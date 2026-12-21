/**
 * 당겨서 새로고침(홈 · 검색). 스크롤이 맨 위일 때 아래로 끌면 표시가 늘어나고, 기준을 넘겨 놓으면 새로고침한다.
 * 앱 화면은 .view 안에서만 스크롤하고 문서 전체는 고정이라(base.css) 브라우저 기본 새로고침이 없다.
 */
export const PULL_TRIGGER = 64
export const PULL_MAX = 96
export const PULL_HOLD = 48

/** 손가락이 움직인 거리 → 표시 높이. 저항을 줘서 절반만 따라오고 최대값에서 멈춘다. */
export function pullDistance(dy: number): number {
  return dy <= 0 ? 0 : Math.min(PULL_MAX, dy * 0.5)
}

export type PullPhase = 'idle' | 'pulling' | 'armed' | 'refreshing'

export function phaseOf(distance: number, refreshing: boolean): PullPhase {
  if (refreshing) return 'refreshing'
  if (distance >= PULL_TRIGGER) return 'armed'
  return distance > 0 ? 'pulling' : 'idle'
}
