<script setup lang="ts" generic="T extends string | number | null">
/** Choosing one thing from a list. Long lists get a search box. */
import { computed, nextTick, ref, useId } from 'vue'
import { useI18n } from 'vue-i18n'
import { Icon } from '@iconify/vue'
import { usePopover } from '@/composables/usePopover'

defineOptions({ inheritAttrs: false })
type Option = { value: T; label: string; hint?: string }
const props = defineProps<{ options: readonly (Option | (T & string))[]; placeholder?: string; disabled?: boolean; id?: string }>()
const emit = defineEmits<{ change: [value: T] }>()
const model = defineModel<T>()
const { t } = useI18n()

const SEARCH_FROM = 10
const uid = useId()
const button = ref<HTMLButtonElement | null>(null)
const panel = ref<HTMLElement | null>(null)
const search = ref<HTMLInputElement | null>(null)
const list = ref<HTMLElement | null>(null)
const { open, show, hide, place } = usePopover(button, panel)

const all = computed<Option[]>(() => props.options.map(o => (typeof o === 'object' && o !== null ? o : { value: o, label: String(o) }) as Option))
const searchable = computed(() => all.value.length >= SEARCH_FROM)
const query = ref('')
const plain = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
const shown = computed(() => {
  const q = plain(query.value.trim())
  return q ? all.value.filter(o => plain(`${o.label} ${o.hint ?? ''}`).includes(q)) : all.value
})
const chosen = computed(() => all.value.find(o => o.value === model.value))
const active = ref(0)

function reveal() {
  nextTick(() => list.value?.children[active.value]?.scrollIntoView({ block: 'nearest' }))
}
async function openList() {
  if (props.disabled) return
  query.value = ''
  active.value = Math.max(0, all.value.findIndex(o => o.value === model.value))
  await show()
  if (searchable.value) search.value?.focus({ preventScroll: true })
  reveal()
}
function close() {
  hide()
  button.value?.focus({ preventScroll: true })
}
function choose(o?: Option) {
  if (!o) return
  const changed = o.value !== model.value
  model.value = o.value
  close()
  if (changed) nextTick(() => emit('change', o.value))
}
function move(to: number) {
  active.value = Math.max(0, Math.min(to, shown.value.length - 1))
  reveal()
}
async function onSearch() {
  active.value = 0
  await nextTick()
  place()
}

// Typing a letter jumps to the next option that starts with it.
let typed = ''
let timer: ReturnType<typeof setTimeout>
function jump(key: string) {
  clearTimeout(timer)
  typed += plain(key)
  timer = setTimeout(() => (typed = ''), 600)
  const from = typed.length > 1 ? active.value : active.value + 1
  const order = [...shown.value.keys()].map(i => (i + from) % shown.value.length)
  const hit = order.find(i => plain(shown.value[i]!.label).startsWith(typed))
  if (hit !== undefined) move(hit)
}

function onKey(e: KeyboardEvent) {
  const inSearch = e.target === search.value
  if (!open.value) {
    if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key)) { e.preventDefault(); openList() }
    return
  }
  const steps: Record<string, number> = { ArrowDown: active.value + 1, ArrowUp: active.value - 1, PageDown: active.value + 8, PageUp: active.value - 8 }
  if (!inSearch) Object.assign(steps, { Home: 0, End: shown.value.length - 1 })
  if (e.key in steps) { e.preventDefault(); move(steps[e.key]!) }
  else if (e.key === 'Enter' || (e.key === ' ' && !inSearch && !typed)) { e.preventDefault(); choose(shown.value[active.value]) }
  else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close() }
  else if (e.key === 'Tab') close()
  else if (!inSearch && e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); jump(e.key) }
}
</script>

<template>
  <div class="relative w-full min-w-0" :class="$attrs.class" @keydown="onKey">
    <button
      v-bind="{ ...$attrs, class: undefined }"
      :id="id" ref="button" type="button" role="combobox" class="field-trigger" aria-haspopup="listbox" :disabled="disabled"
      :aria-expanded="open" :aria-controls="open ? `${uid}-list` : undefined"
      :aria-activedescendant="open && !searchable ? `${uid}-${active}` : undefined"
      @click="open ? close() : openList()"
    >
      <span class="truncate" :class="{ 'text-gray-700': !chosen }">{{ chosen?.label ?? placeholder ?? t('common.field.choose') }}</span>
      <Icon icon="lucide:chevron-down" class="w-5 h-5 shrink-0 text-gray-700" aria-hidden="true" />
    </button>

    <div v-if="open" ref="panel" popover="manual" class="field-popover flex flex-col" @click.prevent>
      <div v-if="searchable" class="p-2 pb-1 shrink-0">
        <input
          ref="search" v-model="query" class="app-inp" type="text" autocomplete="off" role="combobox" aria-expanded="true"
          :aria-controls="`${uid}-list`" :aria-activedescendant="shown.length ? `${uid}-${active}` : undefined"
          :placeholder="t('common.field.search')" :aria-label="t('common.field.search')" @input="onSearch"
        />
      </div>
      <ul :id="`${uid}-list`" ref="list" role="listbox" class="p-2 overflow-y-auto overscroll-contain min-h-0 max-h-80">
        <li
          v-for="(o, i) in shown" :id="`${uid}-${i}`" :key="String(o.value)" role="option" :aria-selected="o.value === model"
          class="flex items-center gap-3 min-h-11 px-3 py-2 rounded-sm cursor-pointer text-base"
          :class="[i === active ? 'bg-gray-300' : '', o.value === model ? 'font-bold' : '']"
          @pointermove="active = i" @click="choose(o)"
        >
          <span class="min-w-0 flex-1">{{ o.label }}<span v-if="o.hint" class="block text-sm font-normal text-gray-700">{{ o.hint }}</span></span>
          <Icon v-if="o.value === model" icon="lucide:check" class="w-5 h-5 shrink-0" aria-hidden="true" />
        </li>
      </ul>
      <p v-if="!shown.length" role="status" class="px-5 pb-5 pt-1 text-base text-gray-700">{{ t('common.field.none') }}</p>
    </div>
  </div>
</template>
