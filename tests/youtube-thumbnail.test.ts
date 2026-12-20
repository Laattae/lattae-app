import { it } from 'node:test'
import assert from 'node:assert/strict'
import { requiresYoutubeConsent, youtubeThumbnailProxyUrl } from '../src/feed/media.ts'

it('routes YouTube thumbnails through the Lattae API so the device does not contact Google before consent', () => {
  assert.equal(youtubeThumbnailProxyUrl('https://api.lattae.test/', 'abcdefghijk'), 'https://api.lattae.test/api/feed/youtube/abcdefghijk/thumbnail')
  assert.equal(youtubeThumbnailProxyUrl('', 'abcdefghijk'), undefined)
  assert.equal(youtubeThumbnailProxyUrl('https://api.lattae.test', '../x'), undefined)
  assert.equal(youtubeThumbnailProxyUrl('https://api.lattae.test', undefined), undefined)
})

it('requires consent only for Google-hosted media', () => {
  assert.equal(requiresYoutubeConsent('https://i.ytimg.com/vi/abcdefghijk/hqdefault.jpg'), true)
  assert.equal(requiresYoutubeConsent('https://www.youtube.com/embed/abcdefghijk'), true)
  assert.equal(requiresYoutubeConsent('https://api.lattae.test/api/feed/youtube/abcdefghijk/thumbnail'), false)
  assert.equal(requiresYoutubeConsent('https://notytimg.com.evil.test/x.jpg'), false)
  assert.equal(requiresYoutubeConsent(undefined), false)
})
