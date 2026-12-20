import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { createYoutubeControl } from '../src/feed/youtube-control.ts'

function fixture(){
  const actions:string[]=[]
  const player={playVideo(){actions.push('play')},pauseVideo(){actions.push('pause')},mute(){actions.push('mute')}}
  let impressions=0, claims=0
  const control=createYoutubeControl(player,()=>impressions++,()=>claims++)
  return {control,actions,impressions:()=>impressions,claims:()=>claims}
}
describe('visible YouTube lifecycle without fabricated playback metrics',()=>{
  it('requires active, foreground and over-half visible before attempting autoplay',()=>{
    const f=fixture(); f.control.ready();f.control.update({active:true,visibleRatio:.5,foreground:true})
    assert.equal(f.actions.includes('play'),false)
    f.control.update({active:true,visibleRatio:.6,foreground:true})
    assert.deepEqual(f.actions.slice(-2),['mute','play'])
    assert.equal(f.impressions(),1)
    f.control.state(1);f.control.state(1)
    assert.equal(f.impressions(),1)
    assert.ok(f.claims()>0)
  })
  it('pauses on scroll or background, and only resets impressions for a new active visit',()=>{
    const f=fixture();f.control.update({active:true,visibleRatio:1,foreground:true});f.control.ready();f.control.state(1)
    f.control.update({active:true,visibleRatio:1,foreground:false});assert.equal(f.actions.at(-1),'pause')
    f.control.update({active:true,visibleRatio:1,foreground:true});f.control.state(1);assert.equal(f.impressions(),1)
    f.control.update({active:false,visibleRatio:1,foreground:true});f.control.state(1);assert.equal(f.actions.at(-1),'pause')
    f.control.update({active:true,visibleRatio:1,foreground:true});f.control.state(1);assert.equal(f.impressions(),2)
  })
  it('does not retry blocked autoplay, accepts manual playback and stops after destruction',()=>{
    const f=fixture();f.control.update({active:true,visibleRatio:1,foreground:true});f.control.ready();f.control.blocked()
    const plays=f.actions.filter(x=>x==='play').length
    f.control.update({active:true,visibleRatio:1,foreground:true})
    assert.equal(f.actions.filter(x=>x==='play').length,plays)
    assert.equal(f.impressions(),1)
    f.control.state(1);assert.equal(f.impressions(),1)
    f.control.destroy();f.control.state(1);assert.equal(f.impressions(),1)
    assert.equal(f.actions.at(-1),'pause')
  })
})
