<script setup lang="ts">
import { Icon } from '@iconify/vue'
import { useData, withBase } from 'vitepress'
import { computed } from 'vue'

const props = defineProps<{
  name: string
  size?: number | string
  /**
   * Mark the icon as decorative (hidden from assistive tech). Use when a visible
   * text label for the same brand sits next to the icon, to avoid double
   * announcements. Default false: the brand name is exposed as the accessible name.
   */
  decorative?: boolean
}>()

const { isDark } = useData()

// a11y: a decorative icon is hidden; otherwise the brand name IS the content,
// so expose it as the accessible name across every render path.
const a11yAttrs = computed(() => {
  const attrs: Record<string, string> = props.decorative
    ? { 'aria-hidden': 'true' }
    : { 'role': 'img', 'aria-label': props.name }
  return attrs
})
const imgAlt = computed(() => (props.decorative ? '' : props.name))

// Local SVG files in /public/icons/
const localSvgMap: Record<string, string> = {
  'inspec': '/icons/inspec.svg',
  'mitre': '/icons/mitre-m.svg',
  'the mitre corporation': '/icons/mitre-m.svg',
  'mitre saf team': '/icons/saf-logo.svg',
  'mitre saf': '/icons/saf-logo.svg',
  'saf': '/icons/saf-logo.svg',
  'emasser': '/icons/saf-logo.svg',
  'vulcan': '/icons/saf-logo.svg',
  'heimdall': '/icons/heimdall.svg',
  'cinc': '/icons/cinc.svg',
  'cinc auditor': '/icons/cinc.svg',
}

// Dark-background variants of the local marks. Keys mirror localSvgMap; a
// brand with no entry here simply keeps its light mark in dark mode.
// Needed because these render through <img>, so page CSS (and currentColor)
// cannot recolour them — the asset itself has to change.
const localSvgDarkMap: Record<string, string> = {
  'cinc': '/icons/cinc-white.svg',
  'cinc auditor': '/icons/cinc-white.svg',
}

// Wide logos that need height-only constraint (wordmarks)
const wideLogos = new Set<string>()

// Brand colors for Simple Icons (to override monochrome default)
const brandColors: Record<string, string> = {
  ansible: '#EE0000',
  aws: '#FF9900',
  amazonwebservices: '#FF9900',
  chef: '#F09820',
  docker: '#2496ED',
  github: '#181717',
  helm: '#0F1689',
  jfrog: '#41BF47',
  kubernetes: '#326CE5',
  mongodb: '#47A248',
  mysql: '#4479A1',
  netlify: '#00C7B7',
  nginx: '#009639',
  npm: '#CB3837',
  owasp: '#000000',
  postgresql: '#4169E1',
  prisma: '#2D3748',
  puppet: '#FFAE1A',
  ruby: '#CC342D',
  salt: '#57BCAD',
  saltproject: '#57BCAD',
  saltstack: '#57BCAD',
  snyk: '#4C4A73',
  sonarqube: '#4E9BCD',
  splunk: '#000000',
  terraform: '#7B42BC',
  trivy: '#1904DA',
  vmware: '#607078',
  nessus: '#00C176',
  tenable: '#00C176',
  rubygems: '#E9573F',
  pypi: '#3775A9',
  homebrew: '#FBB040',
}

// Dark mode color variants for icons with dark colors
const brandColorsDark: Record<string, string> = {
  github: '#FFFFFF',
  owasp: '#FFFFFF',
  prisma: '#FFFFFF',
  snyk: '#A78BFA', // Lighter purple
  splunk: '#FFFFFF',
  vmware: '#E5E7EB',
}

// Map names to Iconify icon names
// Simple Icons: https://icon-sets.iconify.design/simple-icons/
// Lucide: https://icon-sets.iconify.design/lucide/
const iconMap: Record<string, string> = {
  // Technologies
  'ansible': 'simple-icons:ansible',
  'chef': 'simple-icons:chef',
  'terraform': 'simple-icons:terraform',
  'puppet': 'simple-icons:puppet',
  'powershell': 'simple-icons:powershell',
  'test-kitchen': 'simple-icons:chef',
  'ruby': 'simple-icons:ruby',
  'salt': 'simple-icons:saltproject',
  'saltproject': 'simple-icons:saltproject',
  'saltstack': 'simple-icons:saltproject',

  // Cloud & Platforms
  'amazon web services': 'simple-icons:amazonwebservices',
  'aws': 'simple-icons:amazonwebservices',
  'google cloud platform': 'simple-icons:googlecloud',
  'google': 'simple-icons:googlecloud',
  'gcp': 'simple-icons:googlecloud',
  'microsoft azure': 'simple-icons:microsoftazure',
  'azure': 'simple-icons:microsoftazure',
  'netlify': 'simple-icons:netlify',

  // Vendors & Organizations
  'vmware': 'simple-icons:vmware',
  'red hat': 'simple-icons:redhat',
  'redhat': 'simple-icons:redhat',
  'canonical': 'simple-icons:ubuntu',
  'ubuntu': 'simple-icons:ubuntu',
  'docker': 'simple-icons:docker',
  'kubernetes': 'simple-icons:kubernetes',
  'helm': 'simple-icons:helm',
  'npm': 'simple-icons:npm',
  'github': 'simple-icons:github',
  'oracle': 'simple-icons:oracle',
  'apache': 'simple-icons:apache',
  'nginx': 'simple-icons:nginx',
  'mongodb': 'simple-icons:mongodb',
  'postgresql': 'simple-icons:postgresql',
  'mysql': 'simple-icons:mysql',
  'microsoft': 'simple-icons:microsoft',
  'windows': 'simple-icons:windows',

  // Organizations (MITRE handled by localSvgMap)
  'disa': 'lucide:shield',
  'cis': 'lucide:shield',

  // Standards
  'stig': 'lucide:file-check',
  'disa stig': 'lucide:file-check',
  'cis benchmarks': 'lucide:clipboard-check',
  'cis benchmark': 'lucide:clipboard-check',
  'pci-dss': 'lucide:credit-card',
  'nist': 'lucide:landmark',

  // Package registries & distribution
  'rubygems': 'simple-icons:rubygems',
  'pypi': 'simple-icons:pypi',
  'homebrew': 'simple-icons:homebrew',

  // Security Tools
  'snyk': 'simple-icons:snyk',
  'sonarqube': 'simple-icons:sonarqube',
  'splunk': 'simple-icons:splunk',
  'trivy': 'simple-icons:trivy',
  'owasp': 'simple-icons:owasp',
  'jfrog': 'simple-icons:jfrog',
  'jfrog xray': 'simple-icons:jfrog',
  'prisma': 'simple-icons:prisma',
  'prisma cloud': 'simple-icons:prisma',
  'nessus': 'file-icons:nessus',
  'tenable': 'file-icons:nessus',
  'elastic': 'simple-icons:elastic',
  'elasticsearch': 'simple-icons:elastic',
}

// Check for local SVG first
const localSvg = computed(() => {
  const key = props.name.toLowerCase()
  // In dark mode prefer a dark-background variant, falling back to the
  // light mark for brands that do not ship one. isDark is reactive, so the
  // src swaps on theme toggle without any extra markup.
  //
  // Ordering caveat: the exact-then-fuzzy pass runs fully against the dark map
  // before the light map is consulted, so a brand that only FUZZY-matches a
  // dark key would beat its own EXACT light entry. Unreachable with the two
  // keys currently in localSvgDarkMap, but keep it in mind if that map grows.
  const maps = isDark.value
    ? [localSvgDarkMap, localSvgMap]
    : [localSvgMap]
  for (const map of maps) {
    if (map[key])
      return withBase(map[key])
    // Prefer the longest (most specific) key contained in props.name so product
    // names like "MITRE Heimdall" or "MITRE SAF CLI" beat the generic "mitre" key.
    let bestPath: string | null = null
    let bestLen = 0
    for (const [name, path] of Object.entries(map)) {
      if (key.includes(name) && name.length > bestLen) {
        bestPath = path
        bestLen = name.length
      }
    }
    if (bestPath)
      return withBase(bestPath)
    for (const [name, path] of Object.entries(map)) {
      if (name.includes(key))
        return withBase(path)
    }
  }
  return null
})

const iconName = computed(() => {
  if (localSvg.value)
    return null // Use local SVG instead
  const key = props.name.toLowerCase()
  // Try exact match first
  if (iconMap[key])
    return iconMap[key]
  // Try partial match
  for (const [name, icon] of Object.entries(iconMap)) {
    if (key.includes(name) || name.includes(key)) {
      return icon
    }
  }
  return null
})

const iconSize = computed(() => props.size || 24)

// Check if this is a wide logo (wordmark) that needs height-only sizing
const isWideLogo = computed(() => {
  const key = props.name.toLowerCase()
  return wideLogos.has(key)
})

// Get brand color for this icon
const brandColor = computed(() => {
  const key = props.name.toLowerCase()

  // Check if we should use dark mode colors
  const colorMap = isDark.value
    ? brandColorsDark
    : {}

  // Try dark mode color first if in dark mode
  if (isDark.value && colorMap[key])
    return colorMap[key]

  // Try to find dark mode color from iconMap
  if (isDark.value) {
    const icon = iconName.value
    if (icon && icon.startsWith('simple-icons:')) {
      const iconKey = icon.replace('simple-icons:', '')
      if (colorMap[iconKey])
        return colorMap[iconKey]
    }
  }

  // Fall back to regular brand colors
  if (brandColors[key])
    return brandColors[key]

  // Try to find icon name from iconMap and get its color
  const icon = iconName.value
  if (icon && icon.startsWith('simple-icons:')) {
    const iconKey = icon.replace('simple-icons:', '')
    if (brandColors[iconKey])
      return brandColors[iconKey]
  }

  return undefined
})
</script>

<template>
  <!-- Wide logos (wordmarks) - height only, width auto -->
  <img
    v-if="localSvg && isWideLogo"
    :src="localSvg"
    :height="iconSize"
    class="brand-icon brand-icon-local brand-icon-wide"
    :alt="imgAlt"
  >
  <!-- Square logos - fixed width and height -->
  <img
    v-else-if="localSvg"
    :src="localSvg"
    :width="iconSize"
    :height="iconSize"
    class="brand-icon brand-icon-local"
    :alt="imgAlt"
  >
  <Icon
    v-else-if="iconName"
    :icon="iconName"
    :width="iconSize"
    :height="iconSize"
    :style="brandColor ? { color: brandColor } : undefined"
    class="brand-icon"
    v-bind="a11yAttrs"
  />
  <span v-else class="brand-icon-fallback" v-bind="a11yAttrs">
    <Icon icon="lucide:box" :width="iconSize" :height="iconSize" aria-hidden="true" />
  </span>
</template>

<style scoped>
.brand-icon {
  flex-shrink: 0;
}

.brand-icon-wide {
  width: auto;
}

.brand-icon-fallback {
  opacity: 0.5;
}
</style>
