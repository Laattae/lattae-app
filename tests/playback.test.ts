import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { createPlaybackTracker, type PlaybackSample } from '../src/feed/playback.ts'
import type { FeedAction } from '../src/feed/types.ts'

function fixture() {
  const events: FeedAction[] = []
  let id = 0
  const tracker = createPlaybackTracker(20, event => events.push(event), () => `play-${++id}`)
  const at = (time: number, now = time * 1000, extra: Partial<PlaybackSample> = {}): PlaybackSample => ({ currentTime: time, now, active: true, visible: true, paused: false, seeking: false, playbackRate: 1, ...extra })
  const plays = () => events.filter(e => e.type === 'play')
  return { tracker, events, plays, at }
}

describe('real player start and replay measurements', () => {
  it('requires at least one millisecond of actual foreground playback, not a playing signal', () => {
    const { tracker, events, at } = fixture()
    tracker.enter(at(0)); tracker.playing(at(0)); tracker.sample(at(0)); tracker.sample(at(0.0005))
    assert.equal(events.length, 0)
    tracker.sample(at(0.001))
    assert.deepEqual(events, [{ type: 'play', playbackId: 'play-1', watchedSeconds: 0.001, replay: false }])
  })
  it('never counts hidden, inactive, failed, seeking or buffered playback as a start', () => {
    for (const invalid of [{ visible: false }, { active: false }, { paused: true }, { seeking: true }]) {
      const { tracker, events, at } = fixture()
      tracker.enter(at(0)); tracker.playing(at(0)); tracker.sample(at(1, 1000, invalid)); tracker.flush()
      assert.deepEqual(events, [])
    }
    const { tracker, events, at } = fixture()
    tracker.enter(at(0)); tracker.playing(at(0)); tracker.waiting(at(0)); tracker.sample(at(2)); tracker.fail()
    assert.deepEqual(events, [])
  })
  it('keeps one playback ID across pause/resume, heartbeats, seeks and buffering', () => {
    const { tracker, events, plays, at } = fixture()
    tracker.enter(at(0)); tracker.playing(at(0)); tracker.sample(at(5)); tracker.pause(at(5, 5000, { paused: true }))
    tracker.playing(at(5, 10000)); tracker.sample(at(6, 11000))
    tracker.seeking(at(6, 11000)); tracker.seeked(at(15, 11000)); tracker.sample(at(16, 12000))
    tracker.waiting(at(16, 12000)); tracker.playing(at(16, 20000)); tracker.sample(at(17, 21000)); tracker.flush()
    assert.equal(plays().length, 1)
    assert.ok(events.every(e => e.type !== 'view' || e.playbackId === 'play-1'))
    assert.equal(events.filter(e => e.type === 'view').at(-1)?.watchedSeconds, 8)
  })
  it('counts a new replay only after ended and subsequent actual progress', () => {
    const { tracker, events, plays, at } = fixture()
    tracker.enter(at(0)); tracker.playing(at(0)); tracker.sample(at(19)); tracker.ended(at(20, 20000, { paused: true }))
    tracker.playing(at(0, 21000)); assert.equal(plays().length, 1)
    tracker.sample(at(0.1, 21100)); tracker.flush()
    assert.equal(plays().length, 2)
    assert.equal(plays()[0]!.replay, false); assert.equal(plays()[1]!.replay, true)
    assert.notEqual(plays()[0]!.playbackId, plays()[1]!.playbackId)
    assert.equal(events.filter(e => e.type === 'view').at(-1)?.playbackId, plays()[1]!.playbackId)
  })
  it('does not count seeking to the beginning as replay and resets replay status for a new visit', () => {
    const { tracker, plays, at } = fixture()
    tracker.enter(at(0)); tracker.playing(at(0)); tracker.sample(at(1))
    tracker.seeking(at(1)); tracker.seeked(at(0, 1000)); tracker.playing(at(0, 1000)); tracker.sample(at(1, 2000))
    assert.equal(plays().length, 1)
    tracker.leave(); tracker.enter(at(1, 3000)); tracker.playing(at(1, 3000)); tracker.sample(at(2, 4000))
    assert.equal(plays().length, 2); assert.equal(plays()[1]!.replay, false)
  })
})
