import type { FeedVideo } from './types.ts'

export function sourcePlatform(video: Pick<FeedVideo, 'provider'>): 'lattae' | 'youtube' {
  return video.provider === 'youtube' ? 'youtube' : 'lattae'
}

export function youtubeWatchUrl(id: string): string {
  if (!/^[A-Za-z0-9_-]{11}$/.test(id)) throw new Error('유튜브 영상 ID가 올바르지 않습니다.')
  return `https://www.youtube.com/watch?v=${id}`
}

export function validYoutubeThumbnail(value: unknown, id: string): boolean {
  if (value === undefined) return true
  if (typeof value !== 'string') return false
  try {
    const url = new URL(value)
    return url.protocol === 'https:' && url.hostname === 'i.ytimg.com' && !url.port && !url.username && !url.password &&
      new RegExp(`^/(?:vi|vi_webp)/${id}/[A-Za-z0-9_-]+\\.(?:jpg|webp)$`).test(url.pathname) && !url.search && !url.hash
  } catch { return false }
}

/** Media kind comes from validated provenance, never the publisher's display name. */
export function validVideoMedia(item: Record<string, unknown>): boolean {
  if (item.contentKind !== undefined && !['news', 'education', 'analysis', 'company'].includes(String(item.contentKind))) return false
  if (item.provider === 'youtube') {
    const id = item.youtubeVideoId
    return typeof id === 'string' && /^[A-Za-z0-9_-]{11}$/.test(id) &&
      item.id === `youtube-${id}` && item.articleId === `youtube:${id}` &&
      item.sourceUrl === youtubeWatchUrl(id) && item.mediaPath === undefined && item.posterPath === undefined &&
      (item.youtubeChannelId === undefined || (typeof item.youtubeChannelId === 'string' && /^UC[A-Za-z0-9_-]{22}$/.test(item.youtubeChannelId))) &&
      validYoutubeThumbnail(item.thumbnailUrl, id)
  }
  return (item.provider === undefined || item.provider === 'lattae') &&
    item.youtubeVideoId === undefined && item.youtubeChannelId === undefined && item.thumbnailUrl === undefined &&
    typeof item.mediaPath === 'string' && /^feed-\d+-[a-z0-9]+\.mp4$/i.test(item.mediaPath) &&
    (item.posterPath === undefined || (typeof item.posterPath === 'string' && /^thumbnails\/feed-\d+-[a-z0-9]+\.webp$/i.test(item.posterPath)))
}
