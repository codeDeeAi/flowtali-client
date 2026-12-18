<script setup lang="ts">
/** A person's photo, or their initials. Always next to their name, so it is decorative. */
import { computed } from 'vue'

const props = defineProps<{ name?: string | null; photo?: string | null }>()
const initials = computed(() => {
  const words = (props.name ?? '').trim().split(/\s+/).filter(Boolean)
  return ((words[0]?.[0] ?? '') + (words.length > 1 ? words[words.length - 1]![0] : '')).toUpperCase()
})
</script>

<template>
  <span class="grid place-items-center w-11 h-11 shrink-0 rounded-full overflow-hidden bg-gray-400 text-base font-bold" aria-hidden="true">
    <img v-if="photo" :src="photo" alt="" class="w-full h-full object-cover" /><template v-else>{{ initials }}</template>
  </span>
</template>
