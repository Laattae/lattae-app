import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { buildPortfolio, evenWeight, needsHomeScreen, POPULAR_CODES, submitLabel, togglePick } from '../src/lib/onboarding.ts'

const samsung = { code: '005930', name: '삼성전자' }
const hynix = { code: '000660', name: 'SK하이닉스' }
const kakao = { code: '035720', name: '카카오' }

describe('첫 화면: 지켜볼 종목 고르기', () => {
  it('같은 종목을 다시 누르면 뺀다', () => {
    const once = togglePick([], samsung)
    assert.deepEqual(once.map((p) => p.code), ['005930'])
    assert.deepEqual(togglePick(once, samsung), [])
  })

  it('처음 고르면 비중을 고르게 나누고 합이 100을 넘지 않는다', () => {
    assert.equal(evenWeight(3), 33)
    assert.equal(evenWeight(0), 0)
    assert.equal(evenWeight(200), 1)
    const p = buildPortfolio([samsung, hynix, kakao], null, true)
    assert.deepEqual(p.holdings.map((h) => h.weight), [33, 33, 33])
    assert.ok(p.holdings.every((h) => h.alertPct === 7))
    assert.deepEqual(p.keywords, [])
    assert.equal(p.notificationsEnabled, true)
  })

  it('다시 고칠 때 기존 종목의 비중 · 알림 기준과 키워드는 그대로 둔다', () => {
    const existing = { holdings: [{ code: '005930', weight: 60, alertPct: 5 }], keywords: ['반도체'], notificationsEnabled: true }
    const p = buildPortfolio([samsung, hynix, kakao], existing, false)
    assert.deepEqual(p.holdings[0], { code: '005930', weight: 60, alertPct: 5 })
    assert.deepEqual(p.holdings.slice(1).map((h) => h.weight), [20, 20])   // 남은 40을 새 종목 2개가 나눈다
    assert.deepEqual(p.keywords, ['반도체'])
    assert.equal(p.notificationsEnabled, false)
  })

  it('버튼 글자는 다음 할 일을 말한다', () => {
    assert.equal(submitLabel(0, false), '종목을 골라 주세요')
    assert.equal(submitLabel(3, false), '3개 지켜보기')
    assert.equal(submitLabel(2, true), '2개 저장')
  })

  it('iPhone 사파리는 홈 화면 추가 전에만 안내한다', () => {
    assert.equal(needsHomeScreen('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0)', false), true)
    assert.equal(needsHomeScreen('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0)', true), false)
    assert.equal(needsHomeScreen('Mozilla/5.0 (Linux; Android 15)', false), false)
  })

  it('많이 찾는 종목은 6자리 코드이고 겹치지 않는다', () => {
    assert.ok(POPULAR_CODES.every((c) => /^\d{6}$/.test(c)))
    assert.equal(new Set(POPULAR_CODES).size, POPULAR_CODES.length)
  })
})
