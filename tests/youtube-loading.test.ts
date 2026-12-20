import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { loadMixedCatalog } from '../src/feed/youtube-catalog.ts'
import { validateCatalog } from '../src/feed/catalog.ts'
import { sourcePlatform } from '../src/feed/media.ts'

const yt={id:'youtube-AbCdEfGhI_1',articleId:'youtube:AbCdEfGhI_1',provider:'youtube',youtubeVideoId:'AbCdEfGhI_1',title:'뉴스',summary:'',source:'실제 채널',sourceUrl:'https://www.youtube.com/watch?v=AbCdEfGhI_1',publishedAt:null,durationSeconds:90,narrations:[],newsTags:[],stockTags:[],stockCodes:[]}
const native=()=>validateCatalog({schemaVersion:1,items:[{...yt,id:'article-1',articleId:'1',provider:undefined,youtubeVideoId:undefined,sourceUrl:null,mediaPath:'feed-1-test.mp4'}],stocks:[]})
describe('mixed real video sources',()=>{
  it('adds validated YouTube items before ranking and deduplicates matching IDs',async()=>{
    const data=await loadMixedCatalog(native,async()=>({items:[yt]}))
    assert.equal(data.stats.videos,2)
    assert.deepEqual(data.items.map(v=>sourcePlatform(v)),['lattae','youtube'])
    const duplicate=await loadMixedCatalog(()=>data,async()=>({items:[yt]}))
    assert.equal(duplicate.items.length,2)
  })
  it('keeps real YouTube videos when native catalog is missing, with an explicit warning',async()=>{
    const data=await loadMixedCatalog(()=>{throw Error('404')},async()=>({items:[yt]}))
    assert.equal(data.items.length,1)
    assert.deepEqual(data.stocks,[])
    assert.ok(data.warnings?.length)
  })
  it('does not turn failed integrations or malformed YouTube data into an empty success',async()=>{
    await assert.rejects(loadMixedCatalog(native,async()=>{throw Error('503')}),/유튜브/)
    await assert.rejects(loadMixedCatalog(native,async()=>({items:[{...yt,provider:'lattae'}]})))
    await assert.rejects(loadMixedCatalog(()=>{throw Error('404')},async()=>({items:[]})))
  })
  it('uses provenance rather than publisher names for the source badge',()=>{
    assert.equal(sourcePlatform({}), 'lattae')
    assert.equal(sourcePlatform({provider:'youtube'}), 'youtube')
    assert.equal(sourcePlatform({provider:'lattae'}), 'lattae')
  })
})
