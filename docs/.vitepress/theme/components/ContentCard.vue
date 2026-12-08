<script setup lang="ts">
import type { PillarType } from './PillarBadge.vue'
import { withBase } from 'vitepress'
import { computed } from 'vue'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { getStatusVariant } from '@/lib/utils'
import PillarBadge from './PillarBadge.vue'

export interface ContentItem {
  id: string
  slug: string
  name: string
  description?: string
  content_type: 'validation' | 'hardening' | 'library'
  pillar?: string
  target_name?: string
  standard_name?: string
  standard_short_name?: string
  technology_name?: string
  version?: string
  status?: string
  packages?: { registry: string, name: string }[]
  tags?: string[]
}

const props = defineProps<{
  content: ContentItem
}>()

// Valid pillar values for validation
const validPillars = new Set<string>([
  'validate',
  'harden',
  'plan',
  'normalize',
  'visualize',
])

// Use pillar field if available, fallback to content_type derivation
const pillar = computed<PillarType>(() => {
  if (props.content.pillar && validPillars.has(props.content.pillar)) {
    return props.content.pillar as PillarType
  }
  return props.content.content_type === 'validation'
    ? 'validate'
    : 'harden'
})

// For libraries without a target, show the first package name
const footerLabel = computed(() => {
  if (props.content.target_name)
    return props.content.target_name
  if (props.content.packages?.length)
    return props.content.packages[0].name
  return undefined
})

// Generate URL based on content type
const contentUrl = computed(() => {
  return withBase(`/content/${props.content.slug}.html`)
})
</script>

<template>
  <a :href="contentUrl" class="content-card-link">
    <Card class="content-card hover:border-border">
      <CardHeader class="p-6 pb-3">
        <div class="flex flex-wrap items-start justify-between gap-2">
          <CardTitle class="text-[0.9375rem] leading-snug font-semibold text-foreground min-w-0">
            {{ content.name }}
          </CardTitle>
          <div class="flex flex-wrap gap-1">
            <PillarBadge :pillar="pillar" size="sm" :show-label="true" />
            <Badge
              v-if="content.tags?.includes('tool')"
              variant="outline"
              class="text-[0.625rem] px-2 py-0.5"
            >
              Tool
            </Badge>
            <Badge
              v-if="content.status"
              :variant="getStatusVariant(content.status)"
              class="uppercase text-[0.625rem] px-2 py-0.5"
            >
              {{ content.status }}
            </Badge>
            <Badge
              v-if="content.standard_short_name || content.standard_name"
              class="text-[0.625rem] px-2 py-0.5"
            >
              {{ content.standard_short_name || content.standard_name }}
            </Badge>
          </div>
        </div>
      </CardHeader>

      <CardContent class="flex-1 px-6 pt-0 pb-4">
        <p class="text-[0.8125rem] leading-relaxed text-muted-foreground line-clamp-2 m-0">
          {{ content.description }}
        </p>
      </CardContent>

      <CardFooter class="px-6 py-3 border-t border-border/50 text-xs text-muted-foreground mt-auto">
        <span class="font-medium">{{ content.technology_name }}</span>
        <div class="flex items-center gap-1.5 ml-auto">
          <span v-if="content.version" class="font-mono text-[0.6875rem]">v{{ content.version }}</span>
          <Badge
            v-if="footerLabel"
            variant="outline"
            class="text-[0.625rem] px-2 py-0.5 max-w-36 truncate"
          >
            {{ footerLabel }}
          </Badge>
        </div>
      </CardFooter>
    </Card>
  </a>
</template>

<style scoped>
.content-card-link {
  display: block;
  min-width: 0;
  text-decoration: none;
  color: inherit;
}

.content-card {
  height: 100%;
  min-height: 10rem;
  display: flex;
  flex-direction: column;
}
</style>
