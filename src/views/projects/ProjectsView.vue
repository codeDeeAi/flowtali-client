<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { Icon } from '@iconify/vue'
import { useAuthStore } from '@/stores/auth'
import { usePermissions } from '@/composables/usePermissions'
import { ProjectService, type IProject, type IProjectStats } from '@/services/project.service'
import { formatDay, formatMoney } from '@/utils/money'
import Pagination from '@/components/ui/Pagination.vue'
import SegmentedChoice from '@/components/ui/SegmentedChoice.vue'
import ProjectStatus from './ProjectStatus.vue'

const { t, locale } = useI18n()
const { can } = usePermissions()
const authStore = useAuthStore()
const orgId = computed(() => authStore.getCurrentOrganization?.id ?? '')

const STATUSES = ['active', 'draft', 'on_hold', 'completed', 'cancelled'] as const
const PER_PAGE = 15

const projects = ref<IProject[]>([])
const stats = ref<IProjectStats | null>(null)
const total = ref(0)
const page = ref(1)
const status = ref('')
const search = ref('')
const loading = ref(true)
const failed = ref(false)

const filters = computed(() => [
  { value: '', label: label(t('projects.status.all'), stats.value?.total) },
  ...STATUSES.map(s => ({ value: s as string, label: label(t(`projects.status.${s}`), stats.value?.[s]) })),
])
function label(name: string, n?: number) {
  return n === undefined ? name : `${name} ${n}`
}

let latest = 0
async function load() {
  if (!orgId.value) return
  const mine = ++latest
  loading.value = true
  failed.value = false
  try {
    const [list, counts] = await Promise.all([
      ProjectService.list(orgId.value, {
        search: search.value.trim() || undefined, status: status.value || undefined, page: page.value, per_page: PER_PAGE,
      }),
      ProjectService.stats(orgId.value),
    ])
    if (mine !== latest) return
    projects.value = list.data.data.data
    total.value = list.data.data.total
    stats.value = counts.data.data
  } catch {
    if (mine === latest) failed.value = true
  } finally {
    if (mine === latest) loading.value = false
  }
}

function restart() {
  if (page.value === 1) load()
  else page.value = 1
}
let timer: ReturnType<typeof setTimeout>
watch(search, () => { clearTimeout(timer); timer = setTimeout(restart, 300) })
watch(status, restart)
watch(page, load)
onMounted(load)
onBeforeUnmount(() => clearTimeout(timer))

const filtered = computed(() => !!search.value.trim() || !!status.value)
const to = (p: IProject) => ({ name: 'projects.view', params: { id: p.id } })
const day = (iso: string) => formatDay(iso, locale.value, { day: 'numeric', month: 'short', year: 'numeric' })
function dates(p: IProject) {
  if (p.start_date && p.end_date) return t('projects.dates.both', { from: day(p.start_date), to: day(p.end_date) })
  if (p.start_date) return t('projects.dates.from', { date: day(p.start_date) })
  return p.end_date ? t('projects.dates.until', { date: day(p.end_date) }) : t('projects.dates.none')
}
const value = (p: IProject) => (p.contract_value ? formatMoney(p.contract_value, p.currency, locale.value) : t('projects.noValue'))
const documents = (p: IProject) => p.invoice_count + p.receipt_count + p.letterhead_count
</script>

<template>
  <div class="px-4 sm:px-8 xl:px-10 py-7 sm:py-9 max-w-[1760px] mx-auto text-gray-1000">
    <header class="flex flex-wrap items-start justify-between gap-5">
      <div>
        <h1 class="page-title">{{ t('projects.title') }}</h1>
        <p class="page-subtitle">{{ t('projects.create.subtitle') }}</p>
      </div>
      <RouterLink v-if="can('projects.create')" :to="{ name: 'projects.create' }" class="btn-primary"><Icon icon="lucide:plus" class="w-5 h-5" aria-hidden="true" />{{ t('projects.new') }}</RouterLink>
    </header>

    <div class="mt-7 flex flex-wrap items-center justify-between gap-4">
      <SegmentedChoice v-model="status" :options="filters" :label="t('projects.filter')" />
      <div class="relative w-full sm:w-80">
        <Icon icon="lucide:search" class="absolute left-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-700 pointer-events-none" aria-hidden="true" />
        <input v-model="search" type="search" class="app-inp !pl-11" :placeholder="t('projects.search')" :aria-label="t('projects.search')" />
      </div>
    </div>

    <div v-if="failed" role="alert" class="mt-8 flex flex-wrap items-center gap-4">
      <p class="text-base">{{ t('projects.listFailed') }}</p>
      <button type="button" class="btn-ghost" @click="load">{{ t('projects.retry') }}</button>
    </div>

    <div v-else-if="loading && !projects.length" class="mt-6 space-y-3 animate-pulse" aria-hidden="true">
      <div v-for="n in 6" :key="n" class="h-16 rounded-lg bg-gray-200" />
    </div>

    <div v-else-if="!projects.length" class="mt-6 rounded-xl bg-gray-200 px-6 py-14 text-center">
      <h2 class="text-[22px] font-extrabold tracking-tight">{{ filtered ? t('projects.empty.title') : t('projects.empty.first') }}</h2>
      <p class="mt-1 text-base text-gray-700">{{ filtered ? t('projects.empty.filterHint') : t('projects.empty.createHint') }}</p>
      <RouterLink v-if="!filtered && can('projects.create')" :to="{ name: 'projects.create' }" class="btn-primary mt-5">{{ t('projects.empty.createLink') }}</RouterLink>
    </div>

    <div v-else class="mt-6 rounded-xl bg-gray-200 px-2 py-2 sm:px-4 transition-opacity" :class="{ 'opacity-60': loading }" :aria-busy="loading">
      <table class="hidden lg:table w-full text-base">
        <thead>
          <tr class="text-left text-gray-700">
            <th scope="col" class="cell font-medium">{{ t('projects.table.project') }}</th>
            <th scope="col" class="cell font-medium">{{ t('projects.fields.client') }}</th>
            <th scope="col" class="cell font-medium">{{ t('projects.table.dates') }}</th>
            <th scope="col" class="cell font-medium text-right">{{ t('projects.table.documents') }}</th>
            <th scope="col" class="cell font-medium text-right">{{ t('projects.fields.contractValue') }}</th>
            <th scope="col" class="cell font-medium !pl-10">{{ t('projects.sections.status') }}</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="p in projects" :key="p.id" class="row">
            <th scope="row" class="cell text-left font-normal">
              <RouterLink :to="to(p)" class="cover font-bold">{{ p.title }}</RouterLink>
              <span class="block font-mono text-sm text-gray-700">{{ p.number }}</span>
            </th>
            <td class="cell" :class="{ 'text-gray-700': !p.client }">{{ p.client?.name ?? t('projects.noClient') }}</td>
            <td class="cell text-gray-700">{{ dates(p) }}</td>
            <td class="cell text-right tabular-nums">{{ documents(p) }}</td>
            <td class="cell text-right whitespace-nowrap tabular-nums" :class="p.contract_value ? 'font-bold' : 'text-gray-700'">{{ value(p) }}</td>
            <td class="cell !pl-10"><ProjectStatus :status="p.status" /></td>
          </tr>
        </tbody>
      </table>

      <ul class="lg:hidden">
        <li v-for="p in projects" :key="p.id">
          <RouterLink :to="to(p)" class="flex items-start gap-4 p-3 rounded-lg hover:bg-gray-300">
            <span class="min-w-0 flex-1">
              <b class="block text-base">{{ p.title }}</b>
              <span class="block text-base text-gray-700">{{ p.client?.name ?? t('projects.noClient') }}</span>
              <span class="block text-sm text-gray-700">{{ dates(p) }}</span>
            </span>
            <span class="text-right shrink-0"><ProjectStatus class="text-base" :status="p.status" /><span v-if="p.contract_value" class="block text-base tabular-nums">{{ value(p) }}</span></span>
          </RouterLink>
        </li>
      </ul>
    </div>

    <Pagination v-if="!failed && total > PER_PAGE" v-model="page" class="mt-5" :total="total" :per-page="PER_PAGE" />
  </div>
</template>

<style scoped>
.cell { padding: 14px 12px; }
.row { position: relative; border-top: 1px solid var(--color-gray-400); }
.row:hover { background: var(--color-gray-300); }
.cover::after { content: ''; position: absolute; inset: 0; }
</style>
