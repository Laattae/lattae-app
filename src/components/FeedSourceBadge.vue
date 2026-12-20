<script setup lang="ts">
import { computed } from 'vue'
import { sourcePlatform } from '@/feed/media'
import type { FeedVideo } from '@/feed/types'
const props = defineProps<{ provider?: FeedVideo['provider'] }>()
const platform = computed(() => sourcePlatform(props))
const logo = `${import.meta.env.BASE_URL}icon.svg`
</script>

<template>
  <span class="source-badge" role="img" :aria-label="platform === 'youtube' ? '유튜브 원본 영상' : '라떼 제작 영상'"
    :title="platform === 'youtube' ? '유튜브 원본 영상' : '라떼 제작 영상'">
    <svg v-if="platform === 'youtube'" viewBox="0 0 28 20" aria-hidden="true">
      <path fill="#ff0033" d="M27.4 3.1a3.5 3.5 0 0 0-2.5-2.5C22.7 0 14 0 14 0S5.3 0 3.1.6A3.5 3.5 0 0 0 .6 3.1C0 5.3 0 10 0 10s0 4.7.6 6.9a3.5 3.5 0 0 0 2.5 2.5C5.3 20 14 20 14 20s8.7 0 10.9-.6a3.5 3.5 0 0 0 2.5-2.5C28 14.7 28 10 28 10s0-4.7-.6-6.9Z"/>
      <path fill="#fff" d="m11.2 14.3 7.3-4.3-7.3-4.3v8.6Z"/>
    </svg>
    <img v-else :src="logo" alt="" width="20" height="20"/>
  </span>
</template>

<style scoped>
.source-badge { display: inline-flex; flex: none; align-items: center; justify-content: center; width: 22px; height: 20px; vertical-align: middle; text-shadow: none; }
svg { display: block; width: 22px; height: 16px; }
img { display: block; width: 20px; height: 20px; border-radius: 50%; }
</style>
