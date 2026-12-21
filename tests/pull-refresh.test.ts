import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { phaseOf, pullDistance, PULL_MAX, PULL_TRIGGER } from '../src/lib/pull-refresh.ts'

describe('당겨서 새로고침', () => {
  it('끈 거리의 절반만 따라오고 최대에서 멈춘다', () => {
    assert.equal(pullDistance(-20), 0)
    assert.equal(pullDistance(100), 50)
    assert.equal(pullDistance(1000), PULL_MAX)
  })
  it('기준을 넘으면 놓았을 때 새로고침한다', () => {
    assert.equal(phaseOf(0, false), 'idle')
    assert.equal(phaseOf(PULL_TRIGGER - 1, false), 'pulling')
    assert.equal(phaseOf(PULL_TRIGGER, false), 'armed')
    assert.equal(phaseOf(10, true), 'refreshing')
  })
})
