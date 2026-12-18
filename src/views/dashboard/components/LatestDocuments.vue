<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { Icon } from '@iconify/vue'
import http from '@/services/utils/http'
import { useAuthStore } from '@/stores/auth'
import DocStatus from '@/components/ui/DocStatus.vue'
import { formatDay, formatMoney } from '@/utils/money'

interface Row {
  id: string; number: string; status: string; to_name: string | null; to_company: string | null
  currency: string; issue_date: string | null; due_date?: string | null; created_at: string | null; totals?: { total: number }
}

const { t, locale } = useI18n()
const orgId = computed(() => useAuthStore().getCurrentOrganization?.id)
const loading = ref(true)
const failed = ref(false)
const rows = ref<(Row & { kind: 'invoice' | 'receipt' })[]>([])

const load = (kind: 'invoice' | 'receipt') =>
  http.get<{ data: { data: Row[] } }>(`/api/v1/orgs/${orgId.value}/${kind}s`, { params: { per_page: 6 } })
    .then(r => (r.data.data.data ?? []).map(x => ({ ...x, kind })))

onMounted(async () => {
  if (orgId.value) {
    const done = await Promise.allSettled([load('invoice'), load('receipt')])
    failed.value = done.every(d => d.status === 'rejected')
    rows.value = done.flatMap(d => (d.status === 'fulfilled' ? d.value : []))
      .sort((a, b) => (b.created_at ?? '').localeCompare(a.created_at ?? '')).slice(0, 6)
  }
  loading.value = false
})

const today = new Date().toISOString().slice(0, 10)
const late = (r: Row) => !!r.due_date && r.due_date.slice(0, 10) < today
const to = (r: Row & { kind: string }) => ({ name: `${r.kind}s.view`, params: { id: r.id } })
const amount = (r: Row) => formatMoney(Number(r.totals?.total ?? 0), r.currency, locale.value)
</script>

<template>
  <section aria-labelledby="latest">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <h2 id="latest" class="text-2xl font-extrabold tracking-tight">{{ t('dashboard.latest.title') }}</h2>
      <RouterLink :to="{ name: 'invoices' }" class="min-h-11 inline-flex items-center font-bold underline underline-offset-4">{{ t('dashboard.latest.all') }}</RouterLink>
    </div>

    <div v-if="loading" class="mt-3 space-y-3 animate-pulse" aria-hidden="true">
      <div v-for="n in 5" :key="n" class="h-10 rounded-sm bg-gray-200" />
    </div>
    <p v-else-if="failed" class="mt-3 text-base">{{ t('dashboard.latest.failed') }}</p>
    <p v-else-if="!rows.length" class="mt-3 text-base text-gray-700">{{ t('dashboard.latest.empty') }}</p>

    <template v-else>
      <table class="hidden sm:table w-full mt-2 text-base">
        <thead>
          <tr class="text-left text-gray-700">
            <th scope="col" class="cell font-medium">{{ t('dashboard.latest.document') }}</th>
            <th scope="col" class="cell font-medium">{{ t('common.table.client') }}</th>
            <th scope="col" class="cell font-medium">{{ t('common.table.date') }}</th>
            <th scope="col" class="cell font-medium text-right">{{ t('common.table.amount') }}</th>
            <th scope="col" class="cell font-medium pl-8">{{ t('common.table.status') }}</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="r in rows" :key="r.kind + r.id" class="row">
            <th scope="row" class="cell text-left font-normal">
              <RouterLink :to="to(r)" class="cover align-middle inline-flex items-center gap-2.5 font-mono text-sm">
                <Icon :icon="r.kind === 'receipt' ? 'lucide:receipt-text' : 'lucide:file-text'" class="w-5 h-5 shrink-0" aria-hidden="true" />{{ r.number }}
              </RouterLink>
            </th>
            <td class="cell">{{ r.to_name || r.to_company || t('common.status.unknown') }}</td>
            <td class="cell text-gray-700 whitespace-nowrap">{{ formatDay(r.issue_date, locale) }}</td>
            <td class="cell text-right font-bold tabular-nums whitespace-nowrap">{{ amount(r) }}</td>
            <td class="cell pl-8"><DocStatus class="align-middle" :status="r.status" :late="late(r)" /></td>
          </tr>
        </tbody>
      </table>

      <ul class="sm:hidden mt-1">
        <li v-for="r in rows" :key="r.kind + r.id">
          <RouterLink :to="to(r)" class="flex items-center gap-3 min-h-[62px] py-2">
            <Icon :icon="r.kind === 'receipt' ? 'lucide:receipt-text' : 'lucide:file-text'" class="w-6 h-6 shrink-0" aria-hidden="true" />
            <span class="min-w-0 flex-1 leading-tight"><b class="block truncate">{{ r.to_name || r.to_company || t('common.status.unknown') }}</b><span class="font-mono text-sm text-gray-700">{{ r.number }}</span></span>
            <span class="text-right leading-tight"><b class="block tabular-nums">{{ amount(r) }}</b><DocStatus class="text-sm" :status="r.status" :late="late(r)" /></span>
          </RouterLink>
        </li>
      </ul>
    </template>
  </section>
</template>

<style scoped>
.cell { padding: 12px 10px; }
.cell:first-child { padding-left: 0; }
.row { position: relative; border-top: 1px solid var(--color-gray-400); }
.row:hover { background: var(--color-gray-200); }
.cover::after { content: ''; position: absolute; inset: 0; }
</style>
