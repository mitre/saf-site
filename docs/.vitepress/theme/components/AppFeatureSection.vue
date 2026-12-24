<script setup lang="ts">
import type { ToolFeature } from '../../database/schema'
import { withBase } from 'vitepress'
import PageSection from './PageSection.vue'

interface Props {
  feature: ToolFeature
}

defineProps<Props>()
</script>

<template>
  <PageSection
    :orientation="(feature.orientation || 'horizontal') as any"
    ratio="wide-visual"
    :variant="(feature.variant || 'default') as any"
    :reverse="!!feature.reverse"
    :headline="feature.headline"
    :title="feature.title"
    :description="feature.description || ''"
  >
    <img
      v-if="feature.image"
      :src="withBase(feature.image)"
      :alt="feature.imageAlt || feature.title"
      class="screenshot"
    >
  </PageSection>
</template>

<style scoped>
.screenshot {
  width: 100%;
  height: auto;
}
</style>
