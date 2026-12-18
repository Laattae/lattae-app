export interface PreviewTile { id: string; top: number; bottom: number; left: number; right: number }

export function selectPreview(tiles: PreviewTile[], viewport: { top: number; bottom: number; left: number; right: number }): string | null {
  const centerX = (viewport.left + viewport.right) / 2, centerY = (viewport.top + viewport.bottom) / 2
  let selected: string | null = null, distance = Infinity
  for (const tile of tiles) {
    const width = tile.right - tile.left, height = tile.bottom - tile.top
    if (!(width > 0 && height > 0)) continue
    const visibleWidth = Math.max(0, Math.min(tile.right, viewport.right) - Math.max(tile.left, viewport.left))
    const visibleHeight = Math.max(0, Math.min(tile.bottom, viewport.bottom) - Math.max(tile.top, viewport.top))
    if (visibleWidth * visibleHeight / (width * height) < 0.6) continue
    const next = ((tile.left + tile.right) / 2 - centerX) ** 2 + ((tile.top + tile.bottom) / 2 - centerY) ** 2
    if (next < distance) { selected = tile.id; distance = next }
  }
  return selected
}
