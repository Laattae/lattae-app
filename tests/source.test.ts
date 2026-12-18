import { it } from 'node:test'
import assert from 'node:assert/strict'
import { sourceProfile } from '../src/feed/source.ts'

it('maps news sources to a profile name and avatar initial', () => {
  assert.deepEqual(sourceProfile('HANKYUNG'), { name: '한국경제', initial: '한' })
  assert.deepEqual(sourceProfile('  매일경제 '), { name: '매일경제', initial: '매' })
  assert.deepEqual(sourceProfile('reuters'), { name: 'reuters', initial: 'R' })
  assert.deepEqual(sourceProfile('😀뉴스'), { name: '😀뉴스', initial: '😀' })
  assert.deepEqual(sourceProfile(''), { name: '뉴스', initial: '뉴' })
  assert.deepEqual(sourceProfile(undefined), { name: '뉴스', initial: '뉴' })
})
