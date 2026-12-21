import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { createGridCache } from '../src/feed/grid-cache.ts'

describe('피드 그리드 캐시', () => {
  it('같은 계정이면 저장한 결과와 위치를 돌려주고, 시간이 지나면 stale로 표시한다', () => {
    let t = 1_000
    const cache = createGridCache<string[]>({ now: () => t, staleMs: 60_000 })
    assert.equal(cache.read(1), null)
    cache.save(1, ['a', 'b'], 12)
    cache.remember(1, 24, 480)
    assert.deepEqual(cache.read(1), { snapshot: { epoch: 1, savedAt: 1_000, value: ['a', 'b'], count: 24, scrollTop: 480 }, stale: false })
    t += 60_000
    assert.equal(cache.read(1)!.stale, true)
  })
  it('계정이 바뀌면 쓰지 않고, 다른 계정 위치로 덮지 않는다', () => {
    const cache = createGridCache<number>()
    cache.save(1, 7, 12)
    cache.remember(2, 99, 999)
    assert.equal(cache.read(2), null)
    assert.equal(cache.read(1)!.snapshot.count, 12)
    cache.clear()
    assert.equal(cache.read(1), null)
  })
})
