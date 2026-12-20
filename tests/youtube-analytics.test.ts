import { it } from 'node:test'
import assert from 'node:assert/strict'
import { makeFeedEvent } from '../src/feed/recording.ts'
import { createRecommendationRun } from '../src/feed/evaluation.ts'
import type { FeedVideo } from '../src/feed/types.ts'

const youtube: FeedVideo = {
  id:'youtube-abcdefghijk',articleId:'youtube:abcdefghijk',provider:'youtube',youtubeVideoId:'abcdefghijk',
  title:'EXTERNAL_TITLE_NOT_FOR_ANALYTICS',summary:'EXTERNAL_SUMMARY_NOT_FOR_ANALYTICS',source:'channel',
  sourceUrl:'https://www.youtube.com/watch?v=abcdefghijk',publishedAt:null,durationSeconds:60,
  narrations:[],newsTags:[{key:'news:반도체',label:'반도체',weight:.5}],stockTags:[],stockCodes:[],
}
const native: FeedVideo = {...youtube,id:'article-1',articleId:'1',provider:'lattae',youtubeVideoId:undefined,
  mediaPath:'feed-1-native.mp4',title:'Native title',summary:'Native summary',sourceUrl:null}

it('buffers own YouTube interactions without caching external duration',()=>{
  const event=makeFeedEvent(youtube,{type:'like',on:true},{sessionId:'session',sequence:1,source:'player'})
  assert.equal(event.durationSeconds,null)
  assert.equal(event.feedId,youtube.id)
  assert.equal(event.on,true)
  assert.equal(makeFeedEvent(native,{type:'like',on:true},{sessionId:'session',sequence:1,source:'player'}).durationSeconds,60)
})
it('does not accept unobservable YouTube play/watch actions through the recorder',()=>{
  assert.throws(()=>makeFeedEvent(youtube,{type:'view',watchedSeconds:10},{sessionId:'s',sequence:1,source:'player'}))
  assert.throws(()=>makeFeedEvent(youtube,{type:'play',watchedSeconds:1,playbackId:'p',replay:false},{sessionId:'s',sequence:1,source:'player'}))
})
it('keeps recommendation IDs and rankings while omitting external API metadata from the durable queue',async()=>{
  const run=await createRecommendationRun({catalog:{schemaVersion:1,items:[native,youtube],stocks:[],provenance:{},stats:{videos:2,newsTagged:2,stockTagged:0}},
    preferences:{holdings:[],keywords:[]},rows:[native,youtube].map(video=>({video,score:1,reasons:[],exploration:false})),
    source:'player',trigger:'initial',sessionId:'session'})
  assert.equal(run.items[0]!.snapshot?.title,'Native title')
  assert.equal(run.items[1]!.snapshot,null)
  assert.equal(run.items[1]!.feedId,youtube.id)
  assert.doesNotMatch(JSON.stringify(run),/EXTERNAL_TITLE_NOT_FOR_ANALYTICS|EXTERNAL_SUMMARY_NOT_FOR_ANALYTICS/)
})
