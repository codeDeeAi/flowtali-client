<script setup lang="ts">
/** Picking a day. The value is YYYY-MM-DD, or empty when nothing is picked. */
import { computed, nextTick, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { Icon } from '@iconify/vue'
import { usePopover } from '@/composables/usePopover'
import { addDays, addMonths, fromIso, monthGrid, toIso, weekStart } from './calendar'

defineOptions({ inheritAttrs: false })
const props = defineProps<{ min?: string; max?: string; disabled?: boolean; required?: boolean; id?: string; placeholder?: string }>()
const emit = defineEmits<{ change: [value: string] }>()
const model = defineModel<string | null>()
const { t, locale } = useI18n()

const button = ref<HTMLButtonElement | null>(null)
const panel = ref<HTMLElement | null>(null)
const { open, show, hide } = usePopover(button, panel)

const cursor = ref(new Date())
const choosingMonth = ref(false)
const today = ref(toIso(new Date()))
const value = computed(() => fromIso(model.value))
const format = (d: Date, o: Intl.DateTimeFormatOptions) => d.toLocaleDateString(locale.value, o)
const text = computed(() => value.value && format(value.value, { day: 'numeric', month: 'short', year: 'numeric' }))

const weeks = computed(() => monthGrid(cursor.value, weekStart(locale.value)))
const months = computed(() => Array.from({ length: 12 }, (_, i) => format(new Date(2024, i, 1), { month: 'short' })))
const limit = (iso?: string) => iso?.slice(0, 10)
const blocked = (d: Date) => {
  const iso = toIso(d)
  return (!!limit(props.min) && iso < limit(props.min)!) || (!!limit(props.max) && iso > limit(props.max)!)
}

function focusDay() {
  nextTick(() => panel.value?.querySelector<HTMLElement>('[data-cursor]')?.focus({ preventScroll: true }))
}
async function openCalendar() {
  if (props.disabled) return
  today.value = toIso(new Date())
  let start = value.value ?? new Date()
  if (!value.value && blocked(start)) start = fromIso(props.min) ?? fromIso(props.max) ?? start
  cursor.value = start
  choosingMonth.value = false
  await show()
  focusDay()
}
function close() {
  hide()
  button.value?.focus({ preventScroll: true })
}
function pick(iso: string) {
  const changed = iso !== (model.value ?? '')
  model.value = iso
  close()
  if (changed) nextTick(() => emit('change', iso))
}
function page(step: number) {
  cursor.value = addMonths(cursor.value, choosingMonth.value ? step * 12 : step)
}
function pickMonth(i: number) {
  cursor.value = addMonths(cursor.value, i - cursor.value.getMonth())
  choosingMonth.value = false
  focusDay()
}

function onKey(e: KeyboardEvent) {
  if (!open.value) {
    if (e.key === 'ArrowDown') { e.preventDefault(); openCalendar() }
    return
  }
  if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); return close() }
}
function onDayKey(e: KeyboardEvent) {
  const c = cursor.value
  const fromStart = (c.getDay() - weekStart(locale.value) + 7) % 7
  const to: Record<string, () => Date> = {
    ArrowLeft: () => addDays(c, -1), ArrowRight: () => addDays(c, 1), ArrowUp: () => addDays(c, -7), ArrowDown: () => addDays(c, 7),
    Home: () => addDays(c, -fromStart), End: () => addDays(c, 6 - fromStart),
    PageUp: () => addMonths(c, e.shiftKey ? -12 : -1), PageDown: () => addMonths(c, e.shiftKey ? 12 : 1),
  }
  if (!to[e.key]) return
  e.preventDefault()
  cursor.value = to[e.key]!()
  focusDay()
}
function onFocusOut(e: FocusEvent) {
  const next = e.relatedTarget as Node | null
  if (next && !panel.value?.contains(next) && next !== button.value) hide()
}
</script>

<template>
  <div class="relative w-full min-w-0" :class="$attrs.class" @keydown="onKey">
    <button
      v-bind="{ ...$attrs, class: undefined }"
      :id="id" ref="button" type="button" class="field-trigger" aria-haspopup="dialog" :aria-expanded="open" :disabled="disabled"
      @click="open ? close() : openCalendar()"
    >
      <span class="truncate tabular-nums" :class="{ 'text-gray-700': !text }">{{ text || placeholder || t('common.field.pickDate') }}</span>
      <Icon icon="lucide:calendar" class="w-5 h-5 shrink-0 text-gray-700" aria-hidden="true" />
    </button>

    <div
      v-if="open" ref="panel" popover="manual" role="dialog" :aria-label="t('common.field.pickDate')"
      class="field-popover p-3 w-[332px] max-w-[calc(100vw-16px)] overflow-y-auto" @click.prevent @focusout="onFocusOut"
    >
      <div class="flex items-center justify-between gap-1">
        <button type="button" class="nav" :aria-label="t(choosingMonth ? 'common.field.prevYear' : 'common.field.prevMonth')" @click="page(-1)"><Icon icon="lucide:chevron-left" class="w-5 h-5" aria-hidden="true" /></button>
        <button type="button" class="min-h-11 px-4 rounded-full text-base font-bold hover:bg-gray-300 first-letter:uppercase" :aria-expanded="choosingMonth" aria-live="polite" @click="choosingMonth = !choosingMonth">
          {{ choosingMonth ? cursor.getFullYear() : format(cursor, { month: 'long', year: 'numeric' }) }}
        </button>
        <button type="button" class="nav" :aria-label="t(choosingMonth ? 'common.field.nextYear' : 'common.field.nextMonth')" @click="page(1)"><Icon icon="lucide:chevron-right" class="w-5 h-5" aria-hidden="true" /></button>
      </div>

      <div v-if="choosingMonth" class="mt-2 grid grid-cols-3 gap-1">
        <button
          v-for="(m, i) in months" :key="m" type="button" class="min-h-14 rounded-full text-base hover:bg-gray-300"
          :class="i === cursor.getMonth() ? 'bg-gray-300 font-bold' : ''" :aria-pressed="i === cursor.getMonth()" @click="pickMonth(i)"
        >{{ m }}</button>
      </div>

      <table v-else class="mt-1 w-full table-fixed" role="grid" @keydown="onDayKey">
        <thead>
          <tr><th v-for="d in weeks[0]" :key="d.getDay()" scope="col" :abbr="format(d, { weekday: 'long' })" class="h-9 text-sm font-semibold text-gray-700 text-center">{{ format(d, { weekday: 'short' }).slice(0, 2) }}</th></tr>
        </thead>
        <tbody>
          <tr v-for="week in weeks" :key="toIso(week[0]!)">
            <td v-for="d in week" :key="toIso(d)" class="p-0 text-center" :aria-selected="toIso(d) === model?.slice(0, 10)">
              <button
                type="button" class="day" :tabindex="toIso(d) === toIso(cursor) ? 0 : -1" :data-cursor="toIso(d) === toIso(cursor) || undefined"
                :class="{ out: d.getMonth() !== cursor.getMonth(), today: toIso(d) === today, on: toIso(d) === model?.slice(0, 10) }"
                :aria-disabled="blocked(d) || undefined" :aria-current="toIso(d) === today ? 'date' : undefined"
                :aria-label="format(d, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })"
                @click="blocked(d) || pick(toIso(d))"
              >{{ d.getDate() }}</button>
            </td>
          </tr>
        </tbody>
      </table>

      <div class="mt-2 flex justify-between gap-2">
        <button v-if="!required && model" type="button" class="text" @click="pick('')">{{ t('common.field.clear') }}</button>
        <button v-if="!blocked(fromIso(today)!)" type="button" class="text ml-auto" @click="pick(today)">{{ t('common.field.today') }}</button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.nav { display: grid; place-items: center; width: 44px; height: 44px; border-radius: var(--radius-full); }
.text { min-height: 44px; padding: 0 16px; border-radius: var(--radius-full); font-size: 16px; font-weight: 700; }
.day { width: 100%; max-width: 44px; height: 44px; border-radius: var(--radius-full); font-size: 16px; font-variant-numeric: tabular-nums; }
.nav:hover, .text:hover, .day:hover { background: var(--color-gray-300); }
.out { color: var(--color-gray-700); }
.today { font-weight: 800; box-shadow: inset 0 0 0 1px var(--color-control); }
.on, .on:hover { background: var(--color-green-700); color: var(--color-bg-100); font-weight: 700; }
.day[aria-disabled] { opacity: 0.4; cursor: not-allowed; background: none; }
</style>
