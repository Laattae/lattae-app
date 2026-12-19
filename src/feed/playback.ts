import type { FeedAction } from './types.ts'

export interface PlaybackSample {
  currentTime: number
  now: number
  active: boolean
  visible: boolean
  paused: boolean
  seeking: boolean
  playbackRate: number
}

/** Counts real player visits/replays separately from cumulative five-second progress snapshots. */
export function createPlaybackTracker(durationSeconds: number, emit: (action: FeedAction) => void, uuid = () => crypto.randomUUID()) {
  let entered = false, armed = false, completed = false, counted = false, replay = false
  let watched = 0, reported = -1, playbackId = '', previous: PlaybackSample | undefined
  function begin(isReplay: boolean, sample: PlaybackSample) {
    entered = true; armed = false; completed = false; counted = false; replay = isReplay
    watched = 0; reported = -1; playbackId = uuid(); previous = sample
  }
  function flush() {
    if (!counted || watched === reported) return
    emit({ type: 'view', watchedSeconds: watched, playbackId }); reported = watched
  }
  function sample(next: PlaybackSample, includePaused = false) {
    const eligible = entered && armed && next.active && next.visible && !next.seeking && (includePaused || !next.paused)
    if (eligible && previous) {
      const elapsed = Math.max(0, (next.now - previous.now) / 1000)
      const delta = next.currentTime - previous.currentTime
      if (delta > 0 && elapsed > 0) watched = Math.min(durationSeconds, watched + Math.min(delta, elapsed * Math.max(0, next.playbackRate)))
      if (!counted && watched >= 0.001) {
        counted = true
        emit({ type: 'play', watchedSeconds: watched, playbackId, replay })
      }
      if (watched - Math.max(0, reported) >= 5) flush()
    }
    if (!next.active || !next.visible || next.seeking || (!includePaused && next.paused)) armed = false
    previous = next
  }
  return {
    enter(next: PlaybackSample) { begin(false, next) },
    playing(next: PlaybackSample) {
      if (!entered) return
      if (completed) begin(true, next)
      armed = next.active && next.visible && !next.paused && !next.seeking
      previous = next
    },
    sample,
    flush,
    pause(next: PlaybackSample) { sample(next, true); armed = false; flush() },
    waiting(next: PlaybackSample) { sample(next); armed = false },
    seeking(next: PlaybackSample) { armed = false; previous = next },
    seeked(next: PlaybackSample) { previous = next; armed = entered && next.active && next.visible && !next.paused && !next.seeking },
    ended(next: PlaybackSample) { sample(next, true); flush(); armed = false; completed = counted },
    fail() { armed = false; flush() },
    leave() { flush(); entered = false; armed = false; previous = undefined },
  }
}
