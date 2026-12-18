<script setup lang="ts">
import { computed, defineAsyncComponent, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useAuthStore } from '@/stores/auth'
import { useSubscriptionStore } from '@/stores/subscription'
import { AnalyticsService, type IAnalyticsData } from '@/services/analytics.service'
import { currencyName, formatDay, formatMoney } from '@/utils/money'
import { esc, tipHead, tipRow, useChartInk } from '@/components/charts/ink'
import SegmentedChoice from '@/components/ui/SegmentedChoice.vue'

const PaperChart = defineAsyncComponent(() => import('@/components/charts/PaperChart.vue'))

const { t, locale } = useI18n()
const ink = useChartInk()
const orgId = computed(() => useAuthStore().getCurrentOrganization?.id ?? '')
const canAccess = computed(() => useSubscriptionStore().isBusiness)

const period = ref<'6m' | '12m'>('6m')
const currency = ref('')
const data = ref<IAnalyticsData | null>(null)
const loading = ref(true)
const failed = ref(false)
const showTable = ref(false)
let latest = 0

async function load() {
  if (!orgId.value || !canAccess.value) { loading.value = false; return }
  const mine = ++latest
  failed.value = false
  try {
    const res = await AnalyticsService.get(orgId.value, period.value, currency.value || undefined)
    if (mine !== latest) return
    data.value = res.data.data
    currency.value = res.data.data.currency
  } catch {
    if (mine === latest) failed.value = true
  } finally {
    if (mine === latest) loading.value = false
  }
}
onMounted(load)
watch(canAccess, yes => { if (yes && !data.value) load() })
watch(period, load)
watch(currency, next => { if (data.value && next !== data.value.currency) load() })

const periods = computed(() => [{ value: '6m' as const, label: t('analytics.periods.6m') }, { value: '12m' as const, label: t('analytics.periods.12m') }])
const currencies = computed(() => (data.value?.currencies ?? []).map(c => ({ value: c.code, label: c.code, title: currencyName(c.code, locale.value) })))
const code = computed(() => data.value?.currency ?? 'USD')
const money = (v: number) => formatMoney(v, code.value, locale.value, { cents: false })
const short = (v: number) => (v === 0 ? '0' : formatMoney(v, code.value, locale.value, { compact: true }))

/** How many months the loaded data covers, not what was just clicked. */
const span = computed(() => (data.value?.period === '12m' ? 12 : 6))
const months = computed(() => {
  const d = data.value
  if (!d) return []
  const now = new Date()
  const at = <T,>(list: T[], i: number) => list.slice(-span.value)[i]
  return d.revenue_trend.slice(-span.value).map((m, i, all) => {
    const date = new Date(now.getFullYear(), now.getMonth() - (all.length - 1 - i), 1)
    return {
      date,
      long: date.toLocaleDateString(locale.value, { month: 'long' }),
      short: date.toLocaleDateString(locale.value, { month: 'short' }),
      narrow: date.toLocaleDateString(locale.value, { month: 'narrow' }),
      billed: m.billed,
      collected: m.collected,
      invoices: at(d.monthly_volume, i)?.count ?? 0,
      receipts: at(d.monthly_receipt_volume, i)?.count ?? 0,
    }
  })
})
const total = computed(() => months.value.reduce((a, m) => a + m.collected, 0))
const billed = computed(() => months.value.reduce((a, m) => a + m.billed, 0))
const hasMoney = computed(() => total.value > 0 || billed.value > 0)

const summary = computed(() => {
  const first = months.value[0]
  if (!first) return ''
  return t('analytics.summary', {
    from: first.date.toLocaleDateString(locale.value, { month: 'long', year: 'numeric' }),
    to: new Date().toLocaleDateString(locale.value, { day: 'numeric', month: 'long', year: 'numeric' }),
    currency: currencyName(code.value, locale.value),
    billed: money(billed.value),
  })
})
const pace = computed(() => {
  const k = data.value?.kpis
  if (!k || !total.value) return ''
  const days = Math.round(k.avg_days_to_pay.value)
  return t('analytics.pace', { n: days, rate: Math.round(k.collection_rate.value) }, days)
})

// ── Charts ────────────────────────────────────────────────────────────────
const axis = computed(() => ({ axisLine: { show: false }, axisTick: { show: false }, axisLabel: { color: ink.value.muted, fontSize: 15, hideOverlap: true } }))
const values = computed(() => ({ type: 'value', splitNumber: 4, ...axis.value, splitLine: { lineStyle: { color: ink.value.grid } } }))
const band = computed(() => ({ type: 'shadow', shadowStyle: { color: ink.value.muted, opacity: 0.1 } }))
type Hit = { dataIndex: number; name: string; value: number }

const trend = computed(() => {
  const line = (name: string, data: number[], color: string, width: number) => ({
    name, data, color, type: 'line', symbol: 'circle', symbolSize: 9, showSymbol: false,
    lineStyle: { width, cap: 'round', join: 'round' }, itemStyle: { borderColor: ink.value.surface, borderWidth: 2 }, emphasis: { lineStyle: { width } },
  })
  return {
    grid: { left: 4, right: 12, top: 16, bottom: 4, containLabel: true },
    xAxis: { type: 'category', boundaryGap: false, data: months.value.map(m => m.short), ...axis.value, axisPointer: { show: true, type: 'line', lineStyle: { color: ink.value.muted, width: 1, type: 'solid' }, label: { show: false } } },
    yAxis: { ...values.value, axisLabel: { ...axis.value.axisLabel, formatter: short } },
    tooltip: {
      trigger: 'axis',
      formatter: (a: Hit[]) => {
        const m = months.value[a[0]!.dataIndex]!
        return tipHead(m.long) + tipRow(t('analytics.collected'), money(m.collected)) + tipRow(t('analytics.billed'), money(m.billed))
      },
    },
    series: [
      line(t('analytics.billed'), months.value.map(m => m.billed), ink.value.context, 2),
      { ...line(t('analytics.collected'), months.value.map(m => m.collected), ink.value.collected, 3), areaStyle: { color: ink.value.collected, opacity: 0.1 } },
    ],
  }
})

const clients = computed(() => {
  const top = (data.value?.top_clients ?? []).slice(0, 5).map(c => ({ name: c.name, value: c.revenue, rest: false }))
  const rest = (data.value?.kpis.total_revenue.value ?? 0) - top.reduce((a, c) => a + c.value, 0)
  if (rest > 0.5) top.push({ name: t('analytics.everyoneElse'), value: rest, rest: true })
  return top
})
const clientChart = computed(() => ({
  grid: { left: 0, right: 96, top: 0, bottom: 0, containLabel: true },
  xAxis: { type: 'value', show: false },
  yAxis: { type: 'category', inverse: true, data: clients.value.map(c => c.name), ...axis.value, axisLabel: { color: ink.value.ink, fontSize: 16, margin: 14, width: 150, overflow: 'truncate' } },
  tooltip: { trigger: 'item', formatter: (a: Hit) => tipHead(a.name) + tipRow(t('analytics.paidYou'), money(a.value)) + tipRow(t('analytics.share'), `${Math.round((a.value / Math.max(clients.value.reduce((x, c) => x + c.value, 0), 1)) * 100)}%`) },
  series: [{
    type: 'bar', barWidth: 22,
    data: clients.value.map(c => ({ value: c.value, itemStyle: { color: c.rest ? ink.value.context : ink.value.collected, borderRadius: [0, 11, 11, 0] } })),
    label: { show: true, position: 'right', distance: 8, color: ink.value.ink, fontSize: 16, fontWeight: 700, formatter: (a: Hit) => short(a.value) },
  }],
}))

const sentChart = computed(() => {
  const hi = Math.max(...months.value.map(m => m.invoices))
  return {
    grid: { left: 0, right: 4, top: 26, bottom: 0, containLabel: true },
    xAxis: { type: 'category', data: months.value.map(m => (span.value > 6 ? m.narrow + '\u200b'.repeat(m.date.getMonth()) : m.short)), ...axis.value, axisLabel: { ...axis.value.axisLabel, interval: 0, hideOverlap: false } },
    yAxis: { ...values.value, splitNumber: 3, minInterval: 1 },
    tooltip: {
      trigger: 'axis', axisPointer: band.value,
      formatter: (a: Hit[]) => { const m = months.value[a[0]!.dataIndex]!; return tipHead(m.long) + tipRow(t('analytics.invoicesSent'), String(m.invoices)) + tipRow(t('analytics.receiptsIssued'), String(m.receipts)) },
    },
    series: [{
      type: 'bar', barMaxWidth: 24, color: ink.value.column, itemStyle: { borderRadius: [12, 12, 0, 0] },
      data: months.value.map(m => ({ value: m.invoices, label: { show: m.invoices === hi && hi > 0 } })),
      label: { position: 'top', color: ink.value.ink, fontSize: 16, fontWeight: 700 },
    }],
  }
})

const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
const days = computed(() => {
  const first = months.value[0]?.date
  if (!first) return []
  const got = new Map((data.value?.daily_collected ?? []).map(d => [d.date, d.amount]))
  const out: [string, number][] = []
  const now = new Date()
  for (const d = new Date(first); d <= now; d.setDate(d.getDate() + 1)) out.push([iso(d), got.get(iso(d)) ?? 0])
  return out
})
/** Only name a day when it clearly leads; otherwise the chart speaks for itself. */
const bestDay = computed(() => {
  const by = Array(7).fill(0) as number[]
  days.value.forEach(([d, v]) => { by[new Date(`${d}T12:00`).getDay()]! += v })
  const sorted = [...by].sort((a, b) => b - a)
  if (!sorted[0] || sorted[0] < sorted[1]! * 1.15) return ''
  return new Date(2026, 1, 1 + by.indexOf(sorted[0])).toLocaleDateString(locale.value, { weekday: 'long' })
})
const dayTitle = computed(() => (bestDay.value ? t('analytics.days.best', { day: bestDay.value }) : t('analytics.days.title')))
const dayChart = computed(() => {
  const ramp = ink.value.ramp
  const max = Math.max(...days.value.map(d => d[1]), 1)
  return {
    tooltip: {
      trigger: 'item',
      formatter: (a: { value: [string, number] }) => `${tipHead(formatDay(a.value[0], locale.value, { weekday: 'long', day: 'numeric', month: 'long' }))}<br>${esc(a.value[1] ? t('analytics.days.received', { amount: money(a.value[1]) }) : t('analytics.days.nothing'))}`,
    },
    visualMap: {
      type: 'piecewise', show: false, dimension: 1,
      pieces: [{ value: 0, color: ramp[0] }, { gt: 0, lte: max / 4, color: ramp[1] }, { gt: max / 4, lte: max / 2, color: ramp[2] }, { gt: max / 2, lte: max * 0.75, color: ramp[3] }, { gt: max * 0.75, color: ramp[4] }],
    },
    calendar: {
      left: 48, right: 4, top: 30, cellSize: ['auto', 22], range: [days.value[0]?.[0], days.value[days.value.length - 1]?.[0]], splitLine: { show: false },
      itemStyle: { color: 'transparent', borderColor: ink.value.surface, borderWidth: 3 },
      dayLabel: { firstDay: 1, color: ink.value.muted, fontSize: 14, margin: 10, nameMap: [0, 1, 2, 3, 4, 5, 6].map(d => (d % 2 ? new Date(2026, 1, 1 + d).toLocaleDateString(locale.value, { weekday: 'short' }) : '')) },
      monthLabel: { color: ink.value.muted, fontSize: 15, align: 'left', nameMap: Array.from({ length: 12 }, (_, m) => new Date(2026, m, 1).toLocaleDateString(locale.value, { month: 'short' })) },
      yearLabel: { show: false },
    },
    series: [{ type: 'heatmap', coordinateSystem: 'calendar', data: days.value, itemStyle: { borderColor: ink.value.surface, borderWidth: 3, borderRadius: 7 }, emphasis: { itemStyle: { borderColor: ink.value.ink, borderWidth: 2 } } }],
  }
})

const trendLabel = computed(() => `${t('analytics.billedAndCollected')}. ${months.value.map(m => `${m.long}: ${t('analytics.billed')} ${money(m.billed)}, ${t('analytics.collected')} ${money(m.collected)}`).join('. ')}`)
const clientLabel = computed(() => `${t('analytics.topClients')}. ${clients.value.map(c => `${c.name} ${money(c.value)}`).join(', ')}`)
const sentLabel = computed(() => `${t('analytics.invoicesSent')}. ${months.value.map(m => `${m.long} ${m.invoices}`).join(', ')}`)
</script>

<template>
  <div class="px-4 sm:px-8 xl:px-10 py-7 sm:py-9 max-w-[1760px] mx-auto flex flex-col gap-11 text-gray-1000">
    <section v-if="!canAccess" class="max-w-xl py-6">
      <h1 class="page-title">{{ t('analytics.upgrade.title') }}</h1>
      <p class="mt-3 mb-6 text-lg">{{ t('analytics.upgrade.desc') }}</p>
      <RouterLink :to="{ name: 'billing' }" class="btn-primary">{{ t('analytics.upgrade.cta') }}</RouterLink>
    </section>

    <template v-else>
      <header class="flex flex-col gap-5">
        <div>
          <div v-if="loading" class="h-12 w-3/4 rounded-sm bg-gray-200 animate-pulse" role="status"><span class="sr-only">{{ t('analytics.loading') }}</span></div>
          <template v-else>
            <h1 class="page-title">{{ hasMoney ? t(`analytics.headline.${span}`, { amount: money(total) }) : t('analytics.title') }}</h1>
            <p v-if="hasMoney" class="mt-2 text-base text-gray-700 max-w-[75ch]">{{ summary }} {{ pace }}</p>
          </template>
        </div>
        <div class="flex flex-wrap gap-3">
          <SegmentedChoice v-if="currencies.length > 1" v-model="currency" :options="currencies" :label="t('analytics.currency')" />
          <SegmentedChoice v-model="period" :options="periods" :label="t('analytics.period')" />
        </div>
      </header>

      <div v-if="failed" role="alert" class="flex flex-wrap items-center gap-4">
        <p class="text-base">{{ t('analytics.failed') }}</p>
        <button type="button" class="btn-ghost" @click="load">{{ t('analytics.retry') }}</button>
      </div>
      <p v-else-if="!loading && !hasMoney" class="text-lg max-w-[55ch]">{{ t('analytics.empty') }}</p>

      <template v-if="data && hasMoney">
        <section>
          <div class="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
            <div>
              <h2 class="h2">{{ t('analytics.billedAndCollected') }}</h2>
              <ul class="mt-1.5 flex flex-wrap gap-x-6 text-base">
                <li class="inline-flex items-center gap-2"><span class="w-6 h-[3px] rounded-full" :style="{ background: ink.collected }" aria-hidden="true" />{{ t('analytics.collected') }}</li>
                <li class="inline-flex items-center gap-2"><span class="w-6 h-0.5 rounded-full" :style="{ background: ink.context }" aria-hidden="true" />{{ t('analytics.billed') }}</li>
              </ul>
            </div>
            <button type="button" class="min-h-11 font-bold underline underline-offset-4" :aria-expanded="showTable" @click="showTable = !showTable">{{ showTable ? t('analytics.hideFigures') : t('analytics.showFigures') }}</button>
          </div>
          <PaperChart class="mt-2" :option="trend" :label="trendLabel" :height="310" />
          <div v-if="showTable" class="mt-4 overflow-x-auto">
            <table class="w-full min-w-[560px] text-base tabular-nums">
              <thead>
                <tr class="text-gray-700 text-right">
                  <th scope="col" class="cell text-left font-medium">{{ t('analytics.month') }}</th>
                  <th v-for="h in ['billed', 'collected', 'invoicesSent', 'receiptsIssued']" :key="h" scope="col" class="cell font-medium">{{ t(`analytics.${h}`) }}</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="m in months" :key="+m.date" class="border-t border-gray-400 text-right">
                  <th scope="row" class="cell text-left font-normal">{{ m.date.toLocaleDateString(locale, { month: 'long', year: 'numeric' }) }}</th>
                  <td class="cell">{{ money(m.billed) }}</td>
                  <td class="cell font-bold">{{ money(m.collected) }}</td>
                  <td class="cell">{{ m.invoices }}</td>
                  <td class="cell">{{ m.receipts }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <div class="grid gap-x-12 gap-y-11 lg:grid-cols-[1.2fr_1fr]">
          <section class="min-w-0">
            <h2 class="h2">{{ t('analytics.topClients') }}</h2>
            <PaperChart v-if="clients.length" class="mt-3" :option="clientChart" :label="clientLabel" :height="Math.max(90, clients.length * 44)" />
            <p v-else class="mt-3 text-base">{{ t('analytics.noClients') }}</p>
          </section>
          <section class="min-w-0">
            <h2 class="h2">{{ t('analytics.invoicesSent') }}</h2>
            <PaperChart class="mt-3" :option="sentChart" :label="sentLabel" :height="256" />
          </section>
        </div>

        <section v-if="total > 0">
          <h2 class="h2">{{ dayTitle }}</h2>
          <p class="mt-1 text-base text-gray-700">{{ t('analytics.days.hint') }}</p>
          <div class="overflow-x-auto"><PaperChart class="mt-3" :class="span > 6 ? 'min-w-[920px]' : 'min-w-[560px]'" :style="{ maxWidth: span > 6 ? 'none' : '720px' }" :option="dayChart" :label="dayTitle" :height="190" /></div>
        </section>
      </template>
    </template>
  </div>
</template>

<style scoped>
.h2 { font-size: 24px; line-height: 1.2; font-weight: 800; letter-spacing: -0.02em; text-wrap: balance; }
.cell { padding: 10px; }
.cell:first-child { padding-left: 0; }
</style>
