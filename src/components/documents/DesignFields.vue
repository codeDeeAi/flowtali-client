<script setup lang="ts">
/** What the chosen design needs beyond the usual fields: for the document, or for one line item. */
import { computed, useId } from 'vue'
import { useI18n } from 'vue-i18n'
import AppDate from '@/components/form/AppDate.vue'
import AppSelect from '@/components/form/AppSelect.vue'
import { DETAIL_FIELDS, ITEM_FIELDS } from './paper/details'

const props = defineProps<{ design: string; item?: boolean }>()
/** The document's details, or the line item itself. */
const model = defineModel<Record<string, unknown>>({ required: true })
const { t, locale } = useI18n()
const id = useId()
const fields = computed(() => (props.item ? ITEM_FIELDS : DETAIL_FIELDS)[props.design] ?? [])
const set = (key: string, value: unknown) => {
  const next = value === '' || value === undefined ? null : value
  // A line item is edited in place, like its other fields; details are replaced.
  if (props.item) model.value[key] = next
  else model.value = { ...model.value, [key]: next }
}
const text = (key: string) => (model.value[key] ?? '') as string
const typed = (e: Event) => (e.target as HTMLInputElement).value
const typedNumber = (e: Event) => { const n = (e.target as HTMLInputElement).valueAsNumber; return Number.isFinite(n) ? n : null }

const months = computed(() => {
  const now = new Date()
  const list = Array.from({ length: 30 }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() + 6 - i, 1)
    return { value: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`, label: d.toLocaleDateString(locale.value, { month: 'long', year: 'numeric' }) }
  })
  // An older receipt keeps the month it was saved with.
  for (const f of fields.value) {
    const v = text(f.key)
    if (f.type === 'month' && v && !list.some(m => m.value === v)) {
      const [y, m] = v.split('-').map(Number) as [number, number]
      list.push({ value: v, label: new Date(y, m - 1, 1).toLocaleDateString(locale.value, { month: 'long', year: 'numeric' }) })
    }
  }
  return list
})
</script>

<template>
  <div v-if="fields.length" :class="item ? 'grid grid-cols-2 gap-2' : 'space-y-3'">
    <p v-if="!item" class="text-base font-semibold">{{ t('designs.fieldsTitle', { design: t(`designs.names.${design}`) }) }}</p>
    <div v-for="f in fields" :key="f.key" :class="item && fields.length === 1 && 'col-span-2'">
      <label class="app-label" :for="`${id}-${f.key}`">{{ t(`designs.fields.${f.key}`) }}</label>
      <AppDate v-if="f.type === 'date'" :id="`${id}-${f.key}`" :model-value="text(f.key).slice(0, 10)" @update:model-value="set(f.key, $event)" />
      <AppSelect v-else-if="f.type === 'month'" :id="`${id}-${f.key}`" :model-value="text(f.key)" :options="months" @update:model-value="set(f.key, $event)" />
      <textarea v-else-if="f.type === 'area'" :id="`${id}-${f.key}`" rows="4" maxlength="1000" class="app-inp" :value="text(f.key)" @input="set(f.key, typed($event))"></textarea>
      <input v-else-if="f.type === 'number'" :id="`${id}-${f.key}`" type="number" min="0" step="any" inputmode="decimal" class="app-inp" :value="text(f.key)" @input="set(f.key, typedNumber($event))">
      <input v-else :id="`${id}-${f.key}`" type="text" :maxlength="f.key === 'hs_code' ? 30 : f.key === 'event_time' ? 50 : ['marks', 'account', 'gross_weight'].includes(f.key) ? 100 : 255" class="app-inp" :value="text(f.key)" @input="set(f.key, typed($event))">
    </div>
  </div>
</template>
