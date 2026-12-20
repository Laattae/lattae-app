import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { validateCatalog } from '../src/feed/catalog.ts'

export const youtube = () => ({
  id: 'youtube-AbCdEfGhI_1', articleId: 'youtube:AbCdEfGhI_1', provider: 'youtube',
  youtubeVideoId: 'AbCdEfGhI_1', youtubeChannelId: 'UCabcdefghijklmnopqrstuv', contentKind: 'news',
  title: '반도체 실적 설명', summary: '실적 발표 설명', source: '채널 이름',
  sourceUrl: 'https://www.youtube.com/watch?v=AbCdEfGhI_1', publishedAt: '2026-12-20T00:00:00Z',
  thumbnailUrl: 'https://i.ytimg.com/vi/AbCdEfGhI_1/hqdefault.jpg',
  durationSeconds: 90, narrations: [], newsTags: [{key:'news:chip',label:'반도체',weight:1}], stockTags: [], stockCodes: ['005930'],
})
const catalog = (items: unknown[]) => ({schemaVersion:1,items,stocks:[]})
describe('YouTube feed catalog contract', () => {
  it('accepts a YouTube video without inventing an MP4 or article link', () => {
    const result=validateCatalog(catalog([youtube()]))
    assert.equal(result.items[0]?.provider,'youtube')
    assert.equal(result.items[0]?.mediaPath,undefined)
    assert.equal(result.items[0]?.articleId,'youtube:AbCdEfGhI_1')
  })
  it('rejects untrusted thumbnails, ID mismatches and ambiguous media providers', () => {
    for(const change of [
      {thumbnailUrl:'https://i.ytimg.com.attacker.test/a.jpg'}, {thumbnailUrl:'http://i.ytimg.com/vi/AbCdEfGhI_1/hqdefault.jpg'},
      {thumbnailUrl:'https://i.ytimg.com@attacker.test/a.jpg'}, {youtubeVideoId:'../bad'},
      {sourceUrl:'https://www.youtube.com/watch?v=OtherVideo1'}, {id:'article-1'},
      {provider:'other'}, {provider:undefined}, {mediaPath:'feed-1-test.mp4'},
    ]) assert.throws(()=>validateCatalog(catalog([{...youtube(),...change}])))
  })
  it('keeps native video validation and can combine both real media providers', () => {
    const native={...youtube(),id:'article-1',articleId:'1',provider:'lattae',youtubeVideoId:undefined,youtubeChannelId:undefined,thumbnailUrl:undefined,mediaPath:'feed-1-test.mp4',sourceUrl:null}
    assert.equal(validateCatalog(catalog([native,youtube()])).stats.videos,2)
    assert.throws(()=>validateCatalog(catalog([{...native,mediaPath:'../secret.mp4'}])))
  })
})
