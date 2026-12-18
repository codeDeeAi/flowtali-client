<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import type { PaperLine } from './model'

const props = withDefaults(defineProps<{
  lines: PaperLine[]
  /** 'full' has a rate column; 'short' tucks quantity and rate under the description. */
  layout?: 'full' | 'short'
  title?: string
  qtyTitle?: string
}>(), { layout: 'full', title: '', qtyTitle: '' })

const { t } = useI18n()
const head = computed(() => props.title || t('document.table.description'))
</script>

<template>
  <table class="lines" :class="`lines-${layout}`">
    <thead>
      <tr>
        <th scope="col">{{ head }}</th>
        <template v-if="layout === 'full'">
          <th scope="col" class="num c-qty">{{ qtyTitle || t('document.table.qty') }}</th>
          <th scope="col" class="num c-rate">{{ t('document.table.rate') }}</th>
        </template>
        <th scope="col" class="num c-amt">{{ t('document.table.amount') }}</th>
      </tr>
    </thead>
    <tbody>
      <tr v-for="(line, i) in lines" :key="i">
        <td>
          <b>{{ line.title }}</b>
          <span v-if="line.detail" class="detail">{{ line.detail }}</span>
          <span v-if="layout === 'short' && line.qty !== '1'" class="detail">{{ t('document.qtyAtRate', { qty: line.qty, rate: line.rate }) }}</span>
        </td>
        <template v-if="layout === 'full'">
          <td class="num">{{ line.qty }}</td>
          <td class="num">{{ line.rate }}</td>
        </template>
        <td class="num amt">{{ line.amount }}</td>
      </tr>
    </tbody>
  </table>
</template>
