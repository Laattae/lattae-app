import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { recommend, updateReaction } from '../src/feed/ranking.ts'
import type { FeedVideo, StockProfile, FeedHistory } from '../src/feed/types.ts'

const now = Date.parse('2026-12-17T00:00:00Z')
const tag = (label: string) => ({ key: `application:${label}`, label, weight: 1 })
function video(id: string, overrides: Partial<FeedVideo> = {}): FeedVideo {
  return { id, articleId: id, title: id, summary: '', source: 'HANKYUNG', sourceUrl: null, publishedAt: new Date(now).toISOString(), mediaPath: `${id}.mp4`, durationSeconds: 20, narrations: [], newsTags: [], stockTags: [], stockCodes: [], ...overrides }
}
const stock: StockProfile = { code: '005930', name: '삼성전자', aliases: ['삼전'], newsTags: ['반도체'], tags: [tag('데이터센터')] }
const prefs = { holdings: [{ code: stock.code, weight: 25 }], keywords: [] }
const neutral = { holdings: [], keywords: [] }

describe('feed recommendations', () => {
  it('prioritizes explicit holdings and indirect business tags over unrelated articles', () => {
    const items = [video('other'), video('indirect', { stockTags: [tag('데이터센터')] }), video('direct', { stockCodes: [stock.code] })]
    const ranked = recommend(items, [stock], prefs, {}, { now })
    assert.deepEqual(ranked.map((row) => row.video.id), ['direct', 'indirect', 'other'])
    assert.ok(ranked[1]!.reasons.some((reason) => reason.includes('데이터센터')))
  })
  it('maps the existing 바이오 and 플랫폼 interests to NewsTag taxonomy', () => {
    const items = [video('none'), video('bio', { newsTags: [{ key: 'news:바이오·제약', label: '바이오·제약', weight: 0.8 }] })]
    assert.equal(recommend(items, [], { ...neutral, keywords: ['바이오'] }, {}, { now })[0]!.video.id, 'bio')
    const game = video('game', { newsTags: [{ key: 'news:인터넷·게임', label: '인터넷·게임', weight: 0.8 }] })
    assert.equal(recommend([items[0]!, game], [], { ...neutral, keywords: ['플랫폼'] }, {}, { now })[0]!.video.id, 'game')
  })
  it('uses reactions to favor related unseen content and undo removes that signal', () => {
    const liked = video('liked', { stockTags: [tag('데이터센터')] })
    const related = video('related', { stockTags: [tag('데이터센터')] })
    const history = { liked: updateReaction(undefined, liked, { type: 'like', on: true }, now) }
    const ranked = recommend([video('other'), liked, related], [], neutral, history, { now })
    assert.equal(ranked[0]!.video.id, 'related')
    history.liked = updateReaction(history.liked, liked, { type: 'like', on: false }, now)
    assert.equal(recommend([video('other'), related], [], neutral, history, { now })[0]!.score,
      recommend([video('other'), related], [], neutral, {}, { now })[0]!.score)
  })
  it('decays old reactions and penalizes repeat exposure', () => {
    const watched = video('watched', { stockTags: [tag('데이터센터')] })
    const related = video('related', { stockTags: [tag('데이터센터')] })
    const reaction = updateReaction(undefined, watched, { type: 'save', on: true }, now)
    const fresh = recommend([watched, related], [], neutral, { watched: reaction }, { now })
    assert.equal(fresh[0]!.video.id, 'related')
    const old = recommend([related, watched], [], neutral, { watched: { ...reaction, updatedAt: now - 90 * 86400000 } }, { now })
    assert.ok(fresh.find((row) => row.video.id === 'related')!.score > old.find((row) => row.video.id === 'related')!.score)
  })
  it('reserves exploration slots and diversifies adjacent topics without duplicates', () => {
    const items = Array.from({ length: 9 }, (_, index) => video(`a${index}`, { stockTags: [tag('데이터센터')], stockCodes: [stock.code] }))
    items.push(video('discovery', { newsTags: [{ key: 'news:자동차', label: '자동차', weight: 0.8 }] }))
    const ranked = recommend(items, [stock], prefs, {}, { now, limit: 10 })
    assert.equal(ranked.length, 10)
    assert.equal(new Set(ranked.map((row) => row.video.articleId)).size, 10)
    assert.ok(ranked.some((row, index) => index < 5 && row.video.id === 'discovery'))
    assert.equal(ranked[4]!.exploration, true)
  })
  it('honors session exclusions and exhausts without cycling', () => {
    const items = [video('1'), video('2'), video('2-copy', { articleId: '2' })]
    assert.equal(recommend(items, [], neutral, {}, { now }).length, 2)
    assert.deepEqual(recommend(items, [], neutral, {}, { now, exclude: new Set(['1', '2']) }), [])
  })
  it('does not turn skipped-topic penalties into exploration bonuses', () => {
    const skipped = video('skipped', { stockTags: [tag('기피주제')] })
    const disliked = video('disliked-unseen', { stockTags: [tag('기피주제')] })
    const items = [...Array.from({ length: 8 }, (_, index) => video(`good-${index}`, { stockCodes: [stock.code] })), video('neutral'), disliked, skipped]
    const history = { skipped: updateReaction(undefined, skipped, { type: 'view', watchedSeconds: 0.3 }, now) }
    const ranked = recommend(items, [stock], prefs, history, { now, exclude: new Set(['skipped']), limit: 5 })
    assert.equal(ranked[4]!.video.id, 'neutral')
  })
  it('records bounded real watch ratio and reversible likes without accumulating duplicates', () => {
    const item = video('1')
    const viewed = updateReaction(undefined, item, { type: 'view', watchedSeconds: 100 }, now)
    assert.equal(viewed.watchRatio, 1)
    assert.equal(viewed.seenAt, now)
    const liked = updateReaction(viewed, item, { type: 'like', on: true }, now)
    assert.deepEqual(updateReaction(liked, item, { type: 'like', on: true }, now), liked)
    assert.equal(updateReaction(liked, item, { type: 'like', on: false }, now).liked, false)
    const skipped = updateReaction(undefined, item, { type: 'view', watchedSeconds: 0.4 }, now)
    assert.equal(skipped.skipped, true)
    assert.equal(updateReaction(viewed, item, { type: 'view', watchedSeconds: 0.2 }, now).skipped, false)
  })
  it('handles missing tags, missing dates, empty inputs and cold starts', () => {
    assert.deepEqual(recommend([], [], neutral, {}, { now }), [])
    const ranked = recommend([video('old', { publishedAt: 'bad' }), video('new')], [], neutral, {}, { now })
    assert.equal(ranked[0]!.video.id, 'new')
    assert.ok(ranked.every((row) => Number.isFinite(row.score)))
  })
})
