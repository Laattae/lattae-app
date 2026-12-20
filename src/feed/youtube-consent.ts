import { ref } from 'vue'

const KEY = 'lattae.youtube.embeds.v1'
function storedPermission(): boolean {
  try { return localStorage.getItem(KEY) === 'allowed' } catch { return false }
}
export const youtubeEnabled = ref(storedPermission())
/** This browser preference contains no video history or authentication material. */
export function setYoutubeEnabled(enabled: boolean): void {
  youtubeEnabled.value = enabled
  try { if (enabled) localStorage.setItem(KEY, 'allowed'); else localStorage.removeItem(KEY) } catch { /* Playback can still be enabled for this page. */ }
}
