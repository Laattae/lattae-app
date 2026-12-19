import { it } from 'node:test'
import assert from 'node:assert/strict'
import { createFeedTransport } from '../src/feed/transport.ts'

it('never sends old account events with a replacement account token', async () => {
  let sent=0
  let user: {uid:string;getIdToken:()=>Promise<string>} | null
  const a={uid:'a',getIdToken:async()=>{user={uid:'b',getIdToken:async()=>'b-token'};return 'a-token'}}
  user=a
  const t=createFeedTransport('a',{baseUrl:'https://api.example',getUser:async()=>user,fetch:async()=>{sent++;return new Response('{}')}})
  await assert.rejects(t.send([]),/account/i)
  assert.equal(sent,0)
})
it('uses authenticated batches and rejects failed or malformed acknowledgments', async () => {
  let response=new Response('{"acceptedEventIds":["one"]}')
  const t=createFeedTransport('a',{baseUrl:'https://api.example',getUser:async()=>({uid:'a',getIdToken:async()=>'token'}),fetch:async(url,init)=>{
    assert.equal(url,'https://api.example/api/me/feed/events')
    assert.equal((init?.headers as Record<string,string>).Authorization,'Bearer token')
    assert.equal(init?.method,'POST')
    return response
  }})
  assert.deepEqual(await t.send([]),['one'])
  response=new Response('{}',{status:503})
  await assert.rejects(t.send([]),/503/)
  response=new Response('{"acceptedEventIds":true}')
  await assert.rejects(t.send([]),/acknowledgment/)
})
