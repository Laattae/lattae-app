import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { makeFeedEvent, restoreFeedHistory } from '../src/feed/recording.ts'
import { createHistory } from '../src/feed/history.ts'
import type { FeedVideo } from '../src/feed/types.ts'

const video: FeedVideo = { id:'article-1',articleId:'1',title:'',summary:'',source:'',sourceUrl:null,publishedAt:null,mediaPath:'1.mp4',durationSeconds:20,narrations:[],newsTags:[{key:'news:chip',label:'반도체',weight:1}],stockTags:[],stockCodes:['005930'] }
const meta = {sessionId:'00000000-0000-4000-8000-000000000001',sequence:1,source:'player' as const, now:1000}
describe('feed event recording and server restore', () => {
  it('keeps original time, metadata, toggle and playback visit without collecting preview watches', () => {
    const event=makeFeedEvent(video,{type:'view',watchedSeconds:5,playbackId:meta.sessionId},meta)
    assert.equal(event.occurredAt,new Date(1000).toISOString())
    assert.equal(event.watchedSeconds,5)
    assert.equal(event.playbackId,meta.sessionId)
    assert.deepEqual(event.newsTags,['news:chip'])
    assert.deepEqual(event.stockCodes,['005930'])
    assert.equal(event.on,undefined)
    assert.notEqual(event.eventId,makeFeedEvent(video,{type:'impression'},meta).eventId)
  })
  it('replays pending offline events in occurrence order on the server state', () => {
    const server={ [video.id]:{seenAt:1,updatedAt:1,liked:true,saved:false,watchRatio:0.9,skipped:false} }
    const off=makeFeedEvent(video,{type:'like',on:false},{...meta,now:2000,sequence:2})
    const on=makeFeedEvent(video,{type:'like',on:true},meta)
    const restored=restoreFeedHistory(server,[off,on],[video])
    assert.equal(restored[video.id]!.liked,false)
    assert.equal(restored[video.id]!.watchRatio,0.9)
    assert.equal(server[video.id]!.liked,true)
  })
  it('impressions and clicks mark exposure without saving or inventing a skip', () => {
    const disk={getItem:()=>null,setItem:()=>{}}
    const h=createHistory(disk,'a')
    h.record(video,{type:'impression'},100)
    h.record(video,{type:'click'},200)
    assert.deepEqual(h.read()[video.id],{seenAt:200,updatedAt:200,watchRatio:0,skipped:false,liked:false,saved:false})
  })
  it('does not replace a newer server toggle with an older offline event', () => {
    const old=makeFeedEvent(video,{type:'like',on:true},meta)
    const server={ [video.id]:{seenAt:3000,updatedAt:3000,liked:false,saved:false,watchRatio:0,skipped:false,clocks:{like:{occurredAt:2000,sequence:1,eventId:'new'}}} }
    const restored=restoreFeedHistory(server,[old],[video])
    assert.equal(restored[video.id]!.liked,false)
    assert.equal(restored[video.id]!.seenAt,3000)
  })
})
