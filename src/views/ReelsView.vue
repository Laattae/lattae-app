<script setup lang="ts">
import { useRoute } from 'vue-router'
import LegacyReelsView from './LegacyReelsView.vue'
import VideoFeedView from './VideoFeedView.vue'

const route = useRoute()
</script>

<template>
  <VideoFeedView v-if="!route.params.reelId || String(route.params.reelId).startsWith('article-')" />
  <LegacyReelsView v-else />
</template>
