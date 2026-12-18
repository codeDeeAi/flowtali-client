<script setup lang="ts">
/** An invoice with its receipt in front; together they draw an F. */
import { computed } from 'vue'

const props = withDefaults(defineProps<{
  variant?: 'icon' | 'wordmark' | 'full'
  size?: number
  /** 'on-desk' is for bottle green surfaces, in either theme. */
  theme?: 'auto' | 'on-desk'
}>(), { variant: 'full', size: 24, theme: 'auto' })

const ink = computed(() => (props.theme === 'on-desk' ? '#ffffff' : 'var(--color-gray-1000)'))
</script>

<template>
  <span class="logo" :style="{ gap: `${size * 0.36}px`, color: ink, fontSize: `${size * (variant === 'wordmark' ? 1 : 0.86)}px` }">
    <svg v-if="variant !== 'wordmark'" :width="size" :height="size" viewBox="0 0 32 32" :role="variant === 'icon' ? 'img' : undefined" :aria-label="variant === 'icon' ? 'Flowtali' : undefined" :aria-hidden="variant === 'icon' ? undefined : 'true'">
      <path d="M9 2h20v23H9z" fill="#fff" stroke="#08251b" stroke-width="2" stroke-linejoin="round" />
      <path d="M3 7h20v23l-3.3-2.4-3.4 2.4-3.3-2.4-3.3 2.4-3.4-2.4L3 30z" fill="#00c853" stroke="#08251b" stroke-width="2" stroke-linejoin="round" />
      <path d="M9 24V13h9M9 18h7" fill="none" stroke="#08251b" stroke-width="3" />
    </svg>
    <span v-if="variant !== 'icon'">Flowtali</span>
  </span>
</template>

<style scoped>
.logo { display: inline-flex; align-items: center; font-weight: 800; letter-spacing: -0.03em; line-height: 1; user-select: none; }
.logo svg { display: block; flex: none; }
</style>
