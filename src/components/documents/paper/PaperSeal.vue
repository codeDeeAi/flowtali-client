<script setup lang="ts">
/** A round rubber stamp: who around the rim, what across the middle. */
import { computed, useId } from 'vue'

const props = withDefaults(defineProps<{
  text: string
  colour: string
  who?: string
  date?: string
  size?: number
  tilt?: number
}>(), { who: '', date: '', size: 132, tilt: -12 })

const id = useId()
const rim = computed(() => {
  const name = props.who.toUpperCase()
  return name.length > 26 ? name.slice(0, 25).trimEnd() + '…' : name
})
const mid = computed(() => {
  const s = props.text.toLowerCase()
  return s.charAt(0).toUpperCase() + s.slice(1)
})
/** Two lines for phrases, so long stamps keep a readable size. */
const words = computed(() => {
  const w = mid.value.split(/\s+/)
  if (w.length < 2 || mid.value.length < 9) return [mid.value]
  const half = Math.ceil(w.length / 2)
  return [w.slice(0, half).join(' '), w.slice(half).join(' ')]
})
const midSize = computed(() => {
  const n = Math.max(...words.value.map(w => w.length))
  return Math.min(28, Math.round(160 / Math.max(n, 5)))
})
const rimSize = computed(() => (rim.value.length > 20 ? 10.5 : 13))
const top = computed(() => 80 - (words.value.length - 1) * midSize.value / 2 + midSize.value * 0.34 - (props.date ? 5 : 0))
</script>

<template>
  <svg
    class="paper-seal" role="img" :aria-label="mid" :width="size" :height="size" viewBox="0 0 160 160"
    :style="{ transform: `rotate(${tilt}deg)` }"
  >
    <defs><path :id="`${id}-rim`" d="M22 80a58 58 0 0 1 116 0" /></defs>
    <g fill="none" :stroke="colour">
      <circle cx="80" cy="80" r="76" stroke-width="3.5" />
      <circle cx="80" cy="80" r="50" stroke-width="1.5" />
    </g>
    <g :fill="colour" text-anchor="middle" font-family="'Overpass Variable', sans-serif">
      <text v-if="rim" :font-size="rimSize" font-weight="700"><textPath :href="`#${id}-rim`" startOffset="50%">{{ rim }}</textPath></text>
      <text v-for="(w, i) in words" :key="i" x="80" :y="top + i * midSize" :font-size="midSize" font-weight="900">{{ w }}</text>
      <text v-if="date" x="80" :y="top + words.length * midSize - midSize * 0.34 + 10" :font-size="date.length > 14 ? 9.5 : 11" font-weight="600">{{ date }}</text>
    </g>
  </svg>
</template>
