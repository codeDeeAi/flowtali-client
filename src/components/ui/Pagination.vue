<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { Icon } from '@iconify/vue';

const { t } = useI18n();

const props = defineProps<{
  modelValue: number;
  total: number;
  perPage: number;
}>();

const emit = defineEmits<{
  'update:modelValue': [page: number];
}>();

const totalPages = computed(() => Math.max(1, Math.ceil(props.total / props.perPage)));

const from = computed(() => Math.min((props.modelValue - 1) * props.perPage + 1, props.total));
const to   = computed(() => Math.min(props.modelValue * props.perPage, props.total));

// Build page number list with ellipsis
const pages = computed<(number | '...')[]>(() => {
  const total = totalPages.value;
  const cur   = props.modelValue;

  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);

  const result: (number | '...')[] = [1];

  if (cur > 3)              result.push('...');
  for (let p = Math.max(2, cur - 1); p <= Math.min(total - 1, cur + 1); p++) result.push(p);
  if (cur < total - 2)      result.push('...');

  result.push(total);
  return result;
});

const go = (page: number) => {
  if (page < 1 || page > totalPages.value || page === props.modelValue) return;
  emit('update:modelValue', page);
};
</script>

<template>
  <div v-if="total > 0" class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
    <p class="text-base text-gray-700 tabular-nums">{{ t('common.paging.range', { from, to, total }) }}</p>

    <nav v-if="totalPages > 1" :aria-label="t('common.paging.label')" class="flex flex-wrap items-center gap-1">
      <button type="button" class="page" :disabled="modelValue === 1" :aria-label="t('common.paging.prev')" @click="go(modelValue - 1)">
        <Icon icon="lucide:chevron-left" class="w-5 h-5" aria-hidden="true" />
      </button>
      <template v-for="(p, i) in pages" :key="i">
        <span v-if="p === '...'" class="w-8 text-center text-gray-700" aria-hidden="true">…</span>
        <button
          v-else type="button" class="page" :class="{ on: p === modelValue }" :aria-label="t('common.paging.page', { n: p })"
          :aria-current="p === modelValue ? 'page' : undefined" @click="go(p)"
        >{{ p }}</button>
      </template>
      <button type="button" class="page" :disabled="modelValue === totalPages" :aria-label="t('common.paging.next')" @click="go(modelValue + 1)">
        <Icon icon="lucide:chevron-right" class="w-5 h-5" aria-hidden="true" />
      </button>
    </nav>
  </div>
</template>

<style scoped>
.page { display: grid; place-items: center; min-width: 44px; height: 44px; border-radius: var(--radius-full); font-size: 16px; font-weight: 600; font-variant-numeric: tabular-nums; }
.page:hover:enabled { background: var(--color-gray-300); }
.page:disabled { opacity: 0.35; cursor: not-allowed; }
.page.on { background: var(--color-green-700); color: var(--color-bg-100); }
</style>
