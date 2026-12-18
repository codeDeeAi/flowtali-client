<script setup lang="ts" generic="T extends string | number">
defineProps<{ options: { value: T; label: string; title?: string }[]; label: string }>()
const model = defineModel<T>({ required: true })
</script>

<template>
  <div role="group" :aria-label="label" class="inline-flex flex-wrap gap-1 p-1 rounded-full max-sm:rounded-xl bg-bg-200">
    <button
      v-for="o in options" :key="o.value" type="button" :aria-pressed="model === o.value" :title="o.title"
      class="min-h-11 px-4 rounded-full text-base font-bold text-gray-1000 transition-colors"
      :class="model === o.value ? 'bg-gray-100' : 'hover:bg-gray-400'"
      @click="model = o.value"
    >{{ o.label }}</button>
  </div>
</template>
