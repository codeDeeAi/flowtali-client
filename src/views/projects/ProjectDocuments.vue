<script setup lang="ts">
/** The invoices, receipts and letterheads that belong to a project. */
import { computed, onMounted, reactive, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { Icon } from '@iconify/vue'
import { usePermissions } from '@/composables/usePermissions'
import { useNotification } from '@/composables/notification'
import { ProjectService, type IProjectDocSummary } from '@/services/project.service'
import { InvoiceService } from '@/services/invoice.service'
import { ReceiptService } from '@/services/receipt.service'
import { LetterheadService } from '@/services/letterhead.service'
import { formatDay } from '@/utils/money'
import DocStatus from '@/components/ui/DocStatus.vue'
import SegmentedChoice from '@/components/ui/SegmentedChoice.vue'
import PickDialog from './PickDialog.vue'

const props = defineProps<{ orgId: string; projectId: string }>()
const emit = defineEmits<{ changed: [] }>()
const { t, locale } = useI18n()
const { can } = usePermissions()
const { notify } = useNotification()

type Kind = 'invoices' | 'receipts' | 'letterheads'
const KINDS: Kind[] = ['invoices', 'receipts', 'letterheads']
const API = {
  invoices: { one: 'invoice', icon: 'lucide:file-text', load: ProjectService.listInvoices, attach: ProjectService.attachInvoice, detach: ProjectService.detachInvoice, all: InvoiceService.list },
  receipts: { one: 'receipt', icon: 'lucide:receipt-text', load: ProjectService.listReceipts, attach: ProjectService.attachReceipt, detach: ProjectService.detachReceipt, all: ReceiptService.list },
  letterheads: { one: 'letterhead', icon: 'lucide:mail', load: ProjectService.listLetterheads, attach: ProjectService.attachLetterhead, detach: ProjectService.detachLetterhead, all: LetterheadService.list },
} as const

const kind = ref<Kind>('invoices')
const docs = reactive<Record<Kind, IProjectDocSummary[]>>({ invoices: [], receipts: [], letterheads: [] })
const loading = ref(true)
const failed = ref(false)
const busy = ref(false)
const picking = ref(false)

const api = computed(() => API[kind.value])
const rows = computed(() => docs[kind.value])
const choices = computed(() => KINDS.map(k => ({ value: k, label: `${t(`projects.tabs.${k}`)} ${docs[k].length}` })))

async function load() {
  failed.value = false
  const results = await Promise.allSettled(KINDS.map(k => API[k].load(props.orgId, props.projectId)))
  results.forEach((r, i) => { if (r.status === 'fulfilled') docs[KINDS[i]!] = r.value.data.data })
  failed.value = results.some(r => r.status === 'rejected')
  loading.value = false
}
onMounted(load)

async function find(search: string): Promise<IProjectDocSummary[]> {
  const res = await api.value.all(props.orgId, { search: search || undefined, per_page: 20 })
  const linked = new Set(rows.value.map(r => r.id))
  return ((res.data.data as any).data as IProjectDocSummary[]).filter(d => !linked.has(d.id))
}
async function attach(doc: IProjectDocSummary) {
  busy.value = true
  try {
    await api.value.attach(props.orgId, props.projectId, doc.id)
    picking.value = false
    notify(t('projects.toasts.linked'), 'success')
    await load()
    emit('changed')
  } catch (err: any) {
    notify(err?.response?.data?.message ?? t('projects.toasts.linkFailed'), 'error')
  } finally {
    busy.value = false
  }
}
async function detach(doc: IProjectDocSummary) {
  busy.value = true
  try {
    await api.value.detach(props.orgId, props.projectId, doc.id)
    notify(t('projects.toasts.removed'), 'success')
    await load()
    emit('changed')
  } catch {
    notify(t('projects.toasts.removeFailed'), 'error')
  } finally {
    busy.value = false
  }
}

const name = (d: IProjectDocSummary) => d.name ?? d.number
const when = (d: IProjectDocSummary) => formatDay(d.paid_at ?? d.issue_date ?? d.created_at, locale.value, { day: 'numeric', month: 'short', year: 'numeric' })
</script>

<template>
  <section class="rounded-xl bg-gray-200 p-5 sm:p-7" aria-labelledby="project-documents">
    <div class="flex flex-wrap items-center justify-between gap-4">
      <h2 id="project-documents" class="text-[22px] font-extrabold tracking-tight">{{ t('projects.table.documents') }}</h2>
      <SegmentedChoice v-model="kind" :options="choices" :label="t('projects.table.documents')" />
    </div>

    <div v-if="loading" class="mt-4 space-y-3 animate-pulse" aria-hidden="true"><div v-for="n in 3" :key="n" class="h-12 rounded-sm bg-gray-300" /></div>
    <template v-else>
      <p v-if="failed" role="alert" class="mt-4 flex flex-wrap items-center gap-3 text-base">{{ t('projects.documentsFailed') }}<button type="button" class="btn-ghost" @click="load">{{ t('projects.retry') }}</button></p>
      <p v-else-if="!rows.length" class="mt-4 text-base text-gray-700">{{ t(`projects.linked.${kind}`) }}</p>
      <ul v-if="rows.length" class="mt-3">
        <li v-for="d in rows" :key="d.id" class="flex items-center gap-2 border-t border-gray-400 first:border-0">
          <RouterLink :to="{ name: `${kind}.view`, params: { id: d.id } }" class="group min-w-0 flex-1 flex flex-wrap items-center gap-x-4 gap-y-1 min-h-[62px] py-2 text-base">
            <Icon :icon="api.icon" class="w-5 h-5 shrink-0" aria-hidden="true" />
            <span class="min-w-0 flex-1 basis-40">
              <b class="block truncate group-hover:underline underline-offset-4">{{ d.to_name || name(d) }}</b>
              <span class="text-sm text-gray-700"><span v-if="d.to_name" class="font-mono mr-3">{{ name(d) }}</span>{{ when(d) }}</span>
            </span>
            <DocStatus :status="d.status" />
          </RouterLink>
          <button
            v-if="can('projects.update')" type="button" class="grid place-items-center w-11 h-11 shrink-0 rounded-full hover:bg-gray-300" :disabled="busy"
            :aria-label="t('projects.unlink', { name: name(d) })" :title="t('projects.unlink', { name: name(d) })" @click="detach(d)"
          ><Icon icon="lucide:unlink" class="w-5 h-5" aria-hidden="true" /></button>
        </li>
      </ul>
    </template>

    <div class="mt-5 flex flex-wrap gap-3">
      <RouterLink v-if="can(`${kind}.create`)" :to="{ name: `${kind}.create`, query: { project_id: projectId } }" class="btn-ghost"><Icon icon="lucide:plus" class="w-5 h-5" aria-hidden="true" />{{ t(`projects.newDoc.${api.one}`) }}</RouterLink>
      <button v-if="can('projects.update')" type="button" class="btn-ghost" @click="picking = true">{{ t('projects.linkExisting') }}</button>
    </div>

    <PickDialog v-model="picking" :title="t(`projects.linkModal.${api.one}`)" :empty="t('projects.linkModal.none')" :busy="busy" :find="find" @pick="attach">
      <template #default="{ item }">
        <span class="min-w-0 flex-1"><b class="block truncate">{{ item.to_name || name(item) }}</b><span class="text-sm text-gray-700">{{ name(item) }}</span></span>
        <DocStatus :status="item.status" />
      </template>
    </PickDialog>
  </section>
</template>
