import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { parseCopyTable, parseCsv, buildCatalog, matchTerm } from '../scripts/feed-catalog.mjs'

describe('local feed import', () => {
  it('decodes COPY escapes without executing SQL', () => {
    const sql = 'COPY public.article (id, title, video_path) FROM stdin;\n1\t첫\\t기사\\n줄\\\\끝\t\\N\n\\.\n'
    assert.deepEqual(parseCopyTable(sql, 'article'), [{ id: '1', title: '첫\t기사\n줄\\끝', video_path: null }])
  })
  it('parses BOM, embedded commas, quotes and newlines in stock evidence', () => {
    assert.deepEqual(parseCsv('\uFEFFcode,evidence\r\n005930,"a,b\n""quote"""\r\n'), [
      { code: '005930', evidence: 'a,b\n"quote"' },
    ])
  })
  it('matches Latin tokens without matching inside unrelated English words', () => {
    assert.equal(matchTerm('retail daily', 'AI'), false)
    assert.equal(matchTerm('AI 서버와 HBM4', 'AI'), true)
    assert.equal(matchTerm('HBM4 공급', 'HBM'), true)
  })
  it('imports only the authoritative existing completed video per article', () => {
    const articles = [
      { id: '1', title: 'HBM 반도체 공급', body_ko: '데이터센터용 HBM', processing_status: 'COMPLETED', video_path: 'output/videos/feed-1-good.mp4', video_duration_seconds: '20', published_at: '2026-11-20 01:00:00+00' },
      { id: '2', title: '누락', processing_status: 'COMPLETED', video_path: 'output/videos/feed-2-missing.mp4' },
      { id: '3', title: '미완료', processing_status: 'FAILED', video_path: 'output/videos/feed-3-bad.mp4' },
      { id: '4', title: '지역 행사', body_ko: '공원에서 열린 행사', processing_status: 'COMPLETED', video_path: 'output/videos/feed-4-good.mp4', video_duration_seconds: '15' },
    ]
    const catalog = buildCatalog({ articles, scenes: [], files: ['feed-1-good.mp4', 'feed-1-old.mp4', 'feed-3-bad.mp4', 'feed-4-good.mp4'], seeds: { 반도체: ['HBM', '반도체'] }, stockRows: [
      { stock_code: '005930', stock_name: '삼성전자', axis: 'application', value: '데이터센터', confidence: '1', weight: '0.9', idf: '3', match_excluded: 'False' },
      { stock_code: '005930', stock_name: '삼성전자', axis: 'exposure', value: '환율', confidence: '1', weight: '1', idf: '0.1', match_excluded: 'True' },
      { stock_code: '005930', stock_name: '삼성전자', axis: 'product', value: 'HBM', confidence: '0.5', weight: '1', idf: '3', match_excluded: 'False' },
    ], synonyms: [], themeRows: [], aliases: [] })
    assert.deepEqual(catalog.items.map((item: { id: string }) => item.id), ['article-1', 'article-4'])
    assert.deepEqual(catalog.items[0].newsTags.map((tag: { label: string }) => tag.label), ['반도체'])
    assert.deepEqual(catalog.items[0].stockTags.map((tag: { label: string }) => tag.label), ['데이터센터'])
    assert.deepEqual(catalog.items[1].newsTags, [])
    assert.equal(catalog.stocks[0].tags.length, 1)
    assert.equal(catalog.items[0].publishedAt, '2026-11-20T01:00:00.000Z')
  })
})
