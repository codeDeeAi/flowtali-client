<script setup lang="ts">
/** One of the three totals on Home. Sits inside a <dl>. */
defineProps<{ colour: string; label: string; amount: string; note: string }>()
</script>

<template>
  <div class="flex gap-2.5 min-w-0">
    <span class="mt-1 w-4 h-4 rounded-full shrink-0" :style="{ background: colour }" aria-hidden="true" />
    <div class="min-w-0">
      <dt class="text-base">{{ label }}</dt>
      <dd class="text-2xl font-extrabold tracking-tight tabular-nums">{{ amount }}</dd>
      <dd class="text-sm text-gray-700">{{ note }}</dd>
    </div>
  </div>
</template>
