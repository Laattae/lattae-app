import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { selectPreview } from '../src/feed/preview.ts'

const viewport = { top: 50, bottom: 750, left: 0, right: 390 }
describe('scroll preview selection', () => {
  it('selects the visible tile closest to the viewport center', () => {
    const tiles = [
      { id: 'top', top: 60, bottom: 230, left: 130, right: 260 },
      { id: 'side', top: 240, bottom: 410, left: 0, right: 130 },
      { id: 'center', top: 240, bottom: 410, left: 130, right: 260 },
    ]
    assert.equal(selectPreview(tiles, viewport), 'center')
  })
  it('ignores mostly obscured tiles and updates as the scroll position changes', () => {
    const tiles = [{ id: 'clipped', top: -50, bottom: 100, left: 130, right: 260 }, { id: 'visible', top: 400, bottom: 570, left: 130, right: 260 }]
    assert.equal(selectPreview(tiles, viewport), 'visible')
    assert.equal(selectPreview(tiles, { ...viewport, top: 0, bottom: 60 }), null)
    assert.equal(selectPreview([], viewport), null)
  })
})
