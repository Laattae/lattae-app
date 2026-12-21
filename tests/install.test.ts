import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { DISMISS_KEY, dismissGuide, guideDismissed, platformOf, shouldOfferGuide } from '../src/lib/install.ts'

function memory() {
  const m = new Map<string, string>()
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { m.set(k, v) } }
}

describe('휴대폰 앱 설치 안내', () => {
  it('플랫폼을 가른다', () => {
    assert.equal(platformOf('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)'), 'ios')
    assert.equal(platformOf('Mozilla/5.0 (Linux; Android 15; Pixel 9)'), 'android')
    assert.equal(platformOf('Mozilla/5.0 (Windows NT 10.0)'), 'other')
  })
  it('더 이상 안 보기를 누르면 기억하고 다시 띄우지 않는다', () => {
    const s = memory()
    assert.equal(guideDismissed(s), false)
    assert.equal(shouldOfferGuide(false, guideDismissed(s)), true)
    dismissGuide(s)
    assert.equal(s.getItem(DISMISS_KEY), '1')
    assert.equal(shouldOfferGuide(false, guideDismissed(s)), false)
  })
  it('이미 앱으로 열었으면 띄우지 않는다', () => {
    assert.equal(shouldOfferGuide(true, false), false)
  })
})
