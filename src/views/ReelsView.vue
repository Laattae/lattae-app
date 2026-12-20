<script setup lang="ts">
import { useRoute } from 'vue-router'
import LegacyReelsView from './LegacyReelsView.vue'
import VideoFeedView from './VideoFeedView.vue'

const route = useRoute()
</script>

<template>
  <!-- 피드 영상(article-, youtube-)은 새 피드, 그 밖의 id는 급변 릴스 -->
  <VideoFeedView v-if="!route.params.reelId || /^(article|youtube)-/.test(String(route.params.reelId))" />
  <LegacyReelsView v-else />
</template>
