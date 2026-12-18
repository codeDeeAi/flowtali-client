<script setup lang="ts">
/** Home answers three questions: how much is owed, who to chase, what just happened. */
import { computed, defineAsyncComponent, nextTick, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { Icon } from '@iconify/vue'
import { useAuthStore } from '@/stores/auth'
import { usePermissions } from '@/composables/usePermissions'
import { usePaperMotion } from '@/composables/usePaperMotion'
import { AnalyticsService, type IAnalyticsData, type IChaseInvoice } from '@/services/analytics.service'
import { InvoiceService, type IInvoice } from '@/services/invoice.service'
import { currencyName, formatDay, formatMoney } from '@/utils/money'
import { esc, tipHead, useChartInk } from '@/components/charts/ink'
import SegmentedChoice from '@/components/ui/SegmentedChoice.vue'
import SendDocumentModal from '@/components/documents/SendDocumentModal.vue'
import LatestDocuments from './components/LatestDocuments.vue'
import MoneyTotal from './components/MoneyTotal.vue'

const PaperChart = defineAsyncComponent(() => import('@/components/charts/PaperChart.vue'))

const { t, locale } = useI18n()
const authStore = useAuthStore()
const { can } = usePermissions()
const { barFills } = usePaperMotion()
const ink = useChartInk()

const orgId = computed(() => authStore.getCurrentOrganization?.id ?? '')
const seesMoney = computed(() => can('dashboard.revenue.read'))
const data = ref<IAnalyticsData | null>(null)
const loading = ref(true)
const failed = ref(false)
const currency = ref('')
const bar = ref<HTMLElement | null>(null)

async function load() {
  if (!orgId.value || !seesMoney.value) { loading.value = false; return }
  failed.value = false
  try {
    const res = await AnalyticsService.get(orgId.value, '6m', currency.value || undefined)
    data.value = res.data.data
    currency.value = res.data.data.currency
  } catch {
    failed.value = true
  } finally {
    loading.value = false
  }
}
onMounted(async () => {
  await load()
  await nextTick()
  barFills(bar.value?.children ?? null)
})
watch(currency, (next, before) => { if (before && next !== data.value?.currency) load() })

const money = (v: number, cents = false) => formatMoney(v, data.value?.currency ?? 'USD', locale.value, { cents })
const currencies = computed(() => (data.value?.currencies ?? []).map(c => ({ value: c.code, label: c.code, title: currencyName(c.code, locale.value) })))

// The last six calendar months, oldest first; the last one is the month we are in.
const months = computed(() => {
  const now = new Date()
  return (data.value?.revenue_trend ?? []).slice(-6).map((m, i, all) => {
    const d = new Date(now.getFullYear(), now.getMonth() - (all.length - 1 - i), 1)
    return {
      long: d.toLocaleDateString(locale.value, { month: 'long' }),
      short: d.toLocaleDateString(locale.value, { month: 'short' }),
      value: m.collected,
    }
  })
})
const thisMonth = computed(() => months.value[months.value.length - 1])
const paidNow = computed(() => thisMonth.value?.value ?? 0)
const paidCount = computed(() => {
  const now = new Date()
  const key = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
  return (data.value?.daily_collected ?? []).filter(d => d.date.startsWith(key)).reduce((n, d) => n + d.count, 0)
})
const owed = computed(() => (data.value?.open.sent.amount ?? 0) + (data.value?.open.overdue.amount ?? 0))

const parts = computed(() => {
  const d = data.value
  if (!d) return []
  return [
    { key: 'paid', label: t('dashboard.money.paid', { month: thisMonth.value?.long ?? '' }), amount: paidNow.value, count: paidCount.value, colour: 'var(--color-money)' },
    { key: 'waiting', label: t('dashboard.money.waiting'), amount: d.open.sent.amount, count: d.open.sent.count, colour: 'var(--color-waiting)' },
    { key: 'overdue', label: t('dashboard.money.overdue'), amount: d.open.overdue.amount, count: d.open.overdue.count, colour: 'var(--color-overdue)' },
  ]
})
const headline = computed(() => {
  if (!data.value?.currencies.length) return t('dashboard.headline.first')
  return owed.value > 0 ? t('dashboard.headline.owed', { amount: money(owed.value) }) : t('dashboard.headline.clear')
})

const best = computed(() => months.value.reduce((a, m, i) => (m.value > (months.value[a]?.value ?? 0) ? i : a), 0))
const chartTitle = computed(() => {
  const m = months.value[best.value]
  if (!m?.value) return t('dashboard.chart.none')
  return best.value === months.value.length - 1 ? t('dashboard.chart.bestNow', { month: m.long }) : t('dashboard.chart.best', { month: m.long })
})
const chart = computed(() => ({
  grid: { left: 0, right: 0, top: 28, bottom: 0, containLabel: true },
  xAxis: { type: 'category', data: months.value.map(m => m.short), axisLine: { show: true, lineStyle: { color: ink.value.grid } }, axisTick: { show: false }, axisLabel: { color: ink.value.ink, fontSize: 15, interval: 0 } },
  yAxis: { type: 'value', show: false },
  tooltip: {
    trigger: 'axis', axisPointer: { type: 'shadow', shadowStyle: { color: ink.value.muted, opacity: 0.1 } },
    formatter: (a: { dataIndex: number }[]) => {
      const m = months.value[a[0]!.dataIndex]!
      return `${tipHead(m.long)}<br>${esc(t('dashboard.chart.received', { amount: money(m.value) }))}`
    },
  },
  series: [{
    type: 'bar', barMaxWidth: 72, barCategoryGap: '35%', itemStyle: { borderRadius: [12, 12, 0, 0] },
    label: { position: 'top', color: ink.value.ink, fontSize: 15, fontWeight: 700, formatter: (a: { value: number }) => formatMoney(a.value, data.value?.currency ?? 'USD', locale.value, { compact: true }) },
    data: months.value.map((m, i) => ({ value: m.value, label: { show: i === best.value && m.value > 0 }, itemStyle: { color: i === best.value ? ink.value.collected : ink.value.context } })),
  }],
}))
const chartLabel = computed(() => `${chartTitle.value}. ${months.value.map(m => `${m.long}: ${money(m.value)}`).join(', ')}`)

// ── Reminders: the sender always sees the message before it goes. ──
const chasing = ref<IInvoice | null>(null)
const opening = ref('')
const reminded = ref(new Set<string>())
const sendOpen = ref(false)
const chaseFailed = ref('')

async function remind(c: IChaseInvoice) {
  opening.value = c.id
  chaseFailed.value = ''
  try {
    chasing.value = (await InvoiceService.get(orgId.value, c.id)).data.data
    sendOpen.value = true
  } catch {
    chaseFailed.value = c.id
  } finally {
    opening.value = ''
  }
}
function onSent() {
  if (chasing.value) reminded.value = new Set(reminded.value).add(chasing.value.id)
}
</script>

<template>
  <div class="px-4 sm:px-8 xl:px-10 py-7 sm:py-9 max-w-[1760px] mx-auto flex flex-col gap-9 text-gray-1000">
    <header class="flex flex-wrap items-start justify-between gap-5">
      <div class="min-w-0 flex-1 basis-[400px]">
        <div v-if="loading" class="h-12 w-4/5 rounded-sm bg-gray-200 animate-pulse" role="status"><span class="sr-only">{{ t('dashboard.loading') }}</span></div>
        <template v-else>
          <h1 class="page-title">{{ seesMoney && data ? headline : t('dashboard.headline.plain', { org: authStore.getCurrentOrganization?.name ?? '' }) }}</h1>
          <p v-if="data?.currencies.length" class="mt-2 text-base text-gray-700">{{ t('dashboard.today', { date: new Date().toLocaleDateString(locale, { day: 'numeric', month: 'long', year: 'numeric' }), currency: currencyName(data.currency, locale) }) }}</p>
        </template>
      </div>
      <div class="flex flex-wrap items-center gap-3">
        <SegmentedChoice v-if="currencies.length > 1" v-model="currency" :options="currencies" :label="t('dashboard.currency')" />
        <RouterLink v-if="can('invoices.create')" :to="{ name: 'invoices.create' }" class="btn-primary"><Icon icon="lucide:plus" class="w-5 h-5" aria-hidden="true" />{{ t('dashboard.newInvoice') }}</RouterLink>
      </div>
    </header>

    <div v-if="failed" role="alert" class="flex flex-wrap items-center gap-4">
      <p class="text-base">{{ t('dashboard.failed') }}</p>
      <button type="button" class="btn-ghost" @click="load">{{ t('dashboard.retry') }}</button>
    </div>

    <template v-if="seesMoney && data?.currencies.length">
      <!-- With nobody to chase, the totals take that place beside the chart. -->
      <section :aria-label="t('dashboard.money.title')" :class="data.chase.length ? '' : 'contents'">
        <div v-if="parts.some(p => p.amount > 0)" ref="bar" class="money flex gap-1 h-[76px]" aria-hidden="true">
          <div v-for="p in parts.filter(p => p.amount > 0)" :key="p.key" class="min-w-2 origin-left" :style="{ flex: `${p.amount} 1 0`, background: p.colour }" />
        </div>
        <dl v-if="data.chase.length" class="mt-5 grid gap-x-8 gap-y-4 sm:grid-cols-3">
          <MoneyTotal v-for="p in parts" :key="p.key" :colour="p.colour" :label="p.label" :amount="money(p.amount)" :note="t('dashboard.money.invoices', p.count, { named: { n: p.count } })" />
        </dl>
      </section>

      <div class="grid gap-5" :class="data.chase.length ? 'lg:grid-cols-[1.15fr_1fr]' : 'lg:grid-cols-[minmax(260px,1fr)_2.4fr]'">
        <dl v-if="!data.chase.length" class="rounded-xl p-6 bg-gray-200 grid gap-5 content-between sm:grid-cols-3 lg:grid-cols-1">
          <MoneyTotal v-for="p in parts" :key="p.key" :colour="p.colour" :label="p.label" :amount="money(p.amount)" :note="t('dashboard.money.invoices', p.count, { named: { n: p.count } })" />
        </dl>
        <section v-if="data.chase.length" class="rounded-xl p-6 bg-[var(--color-nudge)]">
          <h2 class="text-2xl font-extrabold tracking-tight">{{ t('dashboard.chase.title', data.chase.length) }}</h2>
          <ul class="mt-2">
            <li v-for="c in data.chase" :key="c.id" class="flex flex-wrap items-center gap-x-4 gap-y-2 py-3">
              <div class="min-w-0 flex-1 basis-[180px]">
                <RouterLink :to="{ name: 'invoices.view', params: { id: c.id } }" class="font-bold underline-offset-4 hover:underline">{{ c.client || c.number }}, {{ formatMoney(c.total, c.currency, locale) }}</RouterLink>
                <p class="text-sm">{{ c.days_late > 0 ? t('dashboard.chase.late', { number: c.number, n: c.days_late }, c.days_late) : t('dashboard.chase.overdue', { number: c.number }) }}</p>
                <p v-if="c.last_reminder_at && !reminded.has(c.id)" class="text-sm">{{ t('dashboard.chase.last', { date: formatDay(c.last_reminder_at, locale) }) }}</p>
                <p v-if="chaseFailed === c.id" role="alert" class="text-sm font-semibold text-[var(--color-late)]">{{ t('dashboard.chase.failed') }}</p>
              </div>
              <span v-if="reminded.has(c.id)" role="status" class="inline-flex items-center gap-2 min-h-11 font-bold"><Icon icon="lucide:check" class="w-5 h-5" aria-hidden="true" />{{ t('dashboard.chase.sent') }}</span>
              <button v-else-if="can('invoices.update')" type="button" class="btn-primary" :disabled="opening === c.id" @click="remind(c)">{{ t('dashboard.chase.send') }}</button>
            </li>
          </ul>
        </section>

        <section class="rounded-xl p-6 bg-gray-200 min-w-0">
          <h2 class="mb-4 text-2xl font-extrabold tracking-tight text-balance">{{ chartTitle }}</h2>
          <PaperChart :option="chart" :label="chartLabel" :height="210" />
        </section>
      </div>
    </template>

    <LatestDocuments v-if="can('dashboard.invoices.read')" />

    <SendDocumentModal
      v-if="chasing" v-model="sendOpen" kind="reminder" :doc="chasing"
      :amount="formatMoney(chasing.totals.total, chasing.currency, locale)" @sent="onSent"
    />
  </div>
</template>

<style scoped>
.money > * { border-radius: 8px; }
.money > :first-child { border-radius: 28px 8px 8px 28px; }
.money > :last-child { border-radius: 8px 28px 28px 8px; }
.money > :only-child { border-radius: 28px; }
</style>
