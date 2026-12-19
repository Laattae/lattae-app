import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { validateCatalog } from '../src/feed/catalog.ts'

describe('feed catalog boundary', () => {
  // Catalog/media are uploaded independently; validation tests use a small fixture.
  const source = () => ({schemaVersion:1,items:[{id:'article-1',articleId:'1',title:'뉴스',summary:'요약',source:'TEST',sourceUrl:'https://example.com/news',publishedAt:'2026-12-01T00:00:00Z',mediaPath:'feed-1-abcdef.mp4',durationSeconds:20,narrations:[],newsTags:[] as unknown[],stockTags:[],stockCodes:[]}],stocks:[]})
  it('loads a valid catalog with usable dates and unique article IDs', () => {
    const catalog = validateCatalog(source())
    assert.equal(catalog.items.length, 1)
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
