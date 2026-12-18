import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { validateCatalog } from '../src/feed/catalog.ts'

// 목록 원본은 GCS 버킷에 있다. 로컬 사본(npm run feed:catalog)이 있을 때만 실제 목록으로 검사한다.
const catalogFile = new URL('../public/feed/catalog.json', import.meta.url)

describe('feed catalog boundary', { skip: !existsSync(catalogFile) && 'public/feed/catalog.json 없음(npm run feed:catalog)' }, () => {
  const source = () => JSON.parse(readFileSync(catalogFile, 'utf8'))
  it('loads the actual videos with usable dates, unique article IDs and bounded tag weights', () => {
    const catalog = validateCatalog(source())
    assert.ok(catalog.items.length >= 400)
    assert.equal(new Set(catalog.items.map((item) => item.articleId)).size, catalog.items.length)
    assert.ok(catalog.items.every((item) => item.publishedAt && Number.isFinite(Date.parse(item.publishedAt))))
  })
  it('rejects media traversal, malformed weights and duplicate articles', () => {
    const traversal = source(); traversal.items[0].mediaPath = '../secret.mp4'
    assert.throws(() => validateCatalog(traversal))
    const tag = source(); tag.items[0].newsTags = [{ key: 'news:test', label: 'test', weight: '0.9' }]
    assert.throws(() => validateCatalog(tag))
    const duplicate = source(); duplicate.items.push({ ...duplicate.items[0], id: 'other' })
    assert.throws(() => validateCatalog(duplicate))
  })
  it('rejects unsupported versions and unsafe source links', () => {
    assert.throws(() => validateCatalog({ schemaVersion: 2, items: [], stocks: [] }))
    const link = source(); link.items[0].sourceUrl = 'javascript:alert(1)'
    assert.throws(() => validateCatalog(link))
  })
})
