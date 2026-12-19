import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { LOGIN_PROVIDERS, visibleLoginProviders } from '../src/lib/login-providers.ts'

describe('login providers', () => {
  it('shows only google by default', () => {
    assert.deepEqual(
      visibleLoginProviders().map((provider) => provider.id),
      ['google'],
    )
  })

  it('keeps hidden providers defined so they can be turned back on', () => {
    assert.deepEqual(
      LOGIN_PROVIDERS.map((provider) => provider.id),
      ['kakao', 'google', 'apple'],
    )
    assert.deepEqual(
      visibleLoginProviders(['apple', 'kakao', 'google']).map((provider) => provider.id),
      ['kakao', 'google', 'apple'],
    )
  })

  it('falls back to google instead of rendering no button', () => {
    assert.deepEqual(
      visibleLoginProviders([]).map((provider) => provider.id),
      ['google'],
    )
  })
})
