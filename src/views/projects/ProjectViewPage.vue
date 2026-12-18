<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { Icon } from '@iconify/vue'
import { useAuthStore } from '@/stores/auth'
import { usePermissions } from '@/composables/usePermissions'
import { useNotification } from '@/composables/notification'
import { ProjectService, type IProject } from '@/services/project.service'
import { ClientService } from '@/services/client.service'
import type { IClient } from '@/types/client.types'
import { formatDay, formatMoney } from '@/utils/money'
import AppDialog from '@/components/ui/AppDialog.vue'
import PersonMark from '@/components/ui/PersonMark.vue'
import PickDialog from './PickDialog.vue'
import ProjectActivity from './ProjectActivity.vue'
import ProjectDocuments from './ProjectDocuments.vue'
import ProjectFiles from './ProjectFiles.vue'
import ProjectStatus from './ProjectStatus.vue'

const router = useRouter()
const { t, locale } = useI18n()
const { can } = usePermissions()
const { notify } = useNotification()
const authStore = useAuthStore()
const orgId = computed(() => authStore.getCurrentOrganization?.id ?? '')
const projectId = useRoute().params.id as string

const project = ref<IProject | null>(null)
const state = ref<'loading' | 'ready' | 'missing' | 'failed'>('loading')
const activity = ref<InstanceType<typeof ProjectActivity> | null>(null)

async function load() {
  try {
    project.value = (await ProjectService.get(orgId.value, projectId)).data.data
    state.value = 'ready'
  } catch (err: any) {
    // A failed refresh keeps what is already on the page.
    if (!project.value) state.value = err?.response?.status === 404 ? 'missing' : 'failed'
  }
}
onMounted(load)
function refresh() {
  load()
  activity.value?.reload()
}

const money = (n: number) => formatMoney(n, project.value!.currency, locale.value)
const totals = computed(() => {
  const f = project.value?.financials
  if (!f) return []
  return [
    ...(f.contract_value ? [{ label: t('projects.financials.contractValue'), value: money(f.contract_value) }] : []),
    { label: t('projects.financials.totalInvoiced'), value: money(f.total_invoiced) },
    { label: t('projects.financials.totalReceived'), value: money(f.total_received) },
    { label: t('projects.financials.balance'), value: money(f.balance) },
  ]
})
const share = computed(() => Math.max(0, Math.min(100, project.value?.financials?.paid_percent ?? 0)))
const day = (iso: string) => formatDay(iso, locale.value, { day: 'numeric', month: 'long', year: 'numeric' })

// Client
const choosingClient = ref(false)
const savingClient = ref(false)
const findClients = async (search: string) => (await ClientService.list(orgId.value, { search: search || undefined, per_page: 20 })).data.data.data
async function setClient(client: IClient | null) {
  savingClient.value = true
  try {
    await ProjectService.update(orgId.value, projectId, { client_id: client?.id ?? null })
    choosingClient.value = false
    notify(t(client ? 'projects.toasts.clientAssigned' : 'projects.toasts.clientRemoved'), 'success')
    await load()
  } catch {
    notify(t('projects.toasts.clientUpdateFailed'), 'error')
  } finally {
    savingClient.value = false
  }
}

// Delete
const confirming = ref(false)
const deleting = ref(false)
async function destroy() {
  deleting.value = true
  try {
    await ProjectService.delete(orgId.value, projectId)
    notify(t('projects.toasts.deleted'), 'success')
    router.push({ name: 'projects' })
  } catch {
    notify(t('projects.toasts.deleteFailed'), 'error')
  } finally {
    deleting.value = false
    confirming.value = false
  }
}
</script>

<template>
  <div class="px-4 sm:px-8 xl:px-10 py-7 sm:py-9 max-w-[1760px] mx-auto text-gray-1000">
    <RouterLink :to="{ name: 'projects' }" class="min-h-11 inline-flex items-center gap-2 text-base font-semibold hover:underline underline-offset-4"><Icon icon="lucide:arrow-left" class="w-5 h-5" aria-hidden="true" />{{ t('projects.title') }}</RouterLink>

    <div v-if="state === 'loading'" class="mt-2 space-y-5 animate-pulse" aria-hidden="true">
      <div class="h-12 w-2/3 rounded-sm bg-gray-200" /><div class="h-36 rounded-xl bg-gray-200" /><div class="h-64 rounded-xl bg-gray-200" />
    </div>
    <div v-else-if="state !== 'ready' || !project" role="alert" class="mt-4">
      <h1 class="page-title">{{ t(state === 'missing' ? 'projects.notFound' : 'projects.loadFailed') }}</h1>
      <button v-if="state === 'failed'" type="button" class="btn-ghost mt-5" @click="load">{{ t('projects.retry') }}</button>
    </div>

    <template v-else>
      <header class="flex flex-wrap items-start justify-between gap-5">
        <div class="min-w-0 flex-1 basis-[360px]">
          <h1 class="page-title break-words">{{ project.title }}</h1>
          <p class="mt-2 flex flex-wrap items-center gap-x-5 gap-y-1 text-base"><ProjectStatus :status="project.status" /><span class="font-mono text-gray-700">{{ project.number }}</span></p>
        </div>
        <div class="flex flex-wrap gap-3">
          <RouterLink v-if="can('invoices.create')" :to="{ name: 'invoices.create', query: { project_id: projectId } }" class="btn-primary"><Icon icon="lucide:plus" class="w-5 h-5" aria-hidden="true" />{{ t('projects.newDoc.invoice') }}</RouterLink>
          <RouterLink v-if="can('projects.update')" :to="{ name: 'projects.edit', params: { id: projectId } }" class="btn-ghost">{{ t('projects.editBtn') }}</RouterLink>
          <button v-if="can('projects.delete')" type="button" class="btn-ghost" @click="confirming = true">{{ t('projects.deleteModal.delete') }}</button>
        </div>
      </header>

      <section v-if="totals.length" class="mt-7 rounded-xl bg-gray-200 p-5 sm:p-7" :aria-label="t('projects.financials.title')">
        <dl class="grid gap-x-8 gap-y-5 grid-cols-1 sm:grid-cols-2 xl:grid-cols-4">
          <div v-for="x in totals" :key="x.label"><dt class="text-base">{{ x.label }}</dt><dd class="text-[28px] leading-tight font-extrabold tracking-tight tabular-nums break-words">{{ x.value }}</dd></div>
        </dl>
        <template v-if="project.financials!.total_invoiced > 0">
          <div class="mt-6 h-3.5 rounded-full overflow-hidden bg-gray-400" aria-hidden="true"><div class="h-full rounded-full bg-[var(--color-money,#00c853)]" :style="{ width: `${share}%` }" /></div>
          <p class="mt-2 text-base">{{ t('projects.financials.share', { percent: Math.round(share) }) }}</p>
        </template>
      </section>

      <div class="mt-5 grid gap-5 items-start grid-cols-[minmax(0,1fr)] xl:grid-cols-[minmax(0,1fr)_400px]">
        <div class="grid gap-5 min-w-0">
          <ProjectDocuments :org-id="orgId" :project-id="projectId" @changed="refresh" />
          <ProjectActivity ref="activity" :org-id="orgId" :project-id="projectId" />
        </div>

        <div class="grid gap-5 min-w-0 max-xl:order-first">
          <section class="rounded-xl bg-gray-200 p-5 sm:p-7" aria-labelledby="project-details">
            <h2 id="project-details" class="text-[22px] font-extrabold tracking-tight">{{ t('projects.details.title') }}</h2>
            <p v-if="project.description" class="mt-3 text-base whitespace-pre-line break-words">{{ project.description }}</p>

            <div class="mt-5 flex items-center gap-3 text-base">
              <template v-if="project.client">
                <PersonMark :name="project.client.name" />
                <div class="min-w-0">
                  <RouterLink :to="{ name: 'clients.view', params: { id: project.client.id } }" class="font-bold hover:underline underline-offset-4">{{ project.client.name }}</RouterLink>
                  <p class="text-gray-700 truncate">{{ project.client.company || project.client.email || t('projects.clientPanel.noEmail') }}</p>
                </div>
              </template>
              <p v-else class="text-gray-700">{{ t('projects.clientPanel.assignHint') }}</p>
            </div>
            <div v-if="can('projects.update')" class="mt-4 flex flex-wrap gap-3">
              <button type="button" class="btn-ghost" @click="choosingClient = true">{{ t(project.client ? 'projects.clientPanel.changeClient' : 'projects.clientPanel.assignClient') }}</button>
              <button v-if="project.client" type="button" class="btn-ghost" :disabled="savingClient" @click="setClient(null)">{{ t('projects.clientPanel.removeClient') }}</button>
            </div>

            <dl class="mt-6 grid gap-3 text-base">
              <div v-if="project.start_date" class="pair"><dt>{{ t('projects.fields.startDate') }}</dt><dd>{{ day(project.start_date) }}</dd></div>
              <div v-if="project.end_date" class="pair"><dt>{{ t('projects.fields.endDate') }}</dt><dd>{{ day(project.end_date) }}</dd></div>
              <div class="pair"><dt>{{ t('projects.fields.statusTracking') }}</dt><dd>{{ t(`projects.tracking.${project.status_tracking}`) }}</dd></div>
            </dl>
          </section>
          <ProjectFiles :org-id="orgId" :project-id="projectId" />
        </div>
      </div>
    </template>

    <PickDialog
      v-model="choosingClient" :title="t(project?.client ? 'projects.clientPanel.changeClient' : 'projects.clientPanel.assignClient')"
      :empty="t('projects.clientPanel.noClientsFound')" :busy="savingClient" :find="findClients" @pick="setClient"
    >
      <template #default="{ item }">
        <PersonMark :name="item.full_name" />
        <span class="min-w-0 flex-1"><b class="block truncate">{{ item.full_name }}</b><span v-if="item.company" class="block truncate text-sm text-gray-700">{{ item.company }}</span></span>
        <Icon v-if="item.id === project?.client?.id" icon="lucide:check" class="w-5 h-5" aria-hidden="true" />
      </template>
    </PickDialog>

    <AppDialog v-model="confirming" :title="t('projects.deleteModal.title')" :text="t('projects.deleteModal.body')" @submit="destroy">
      <template #actions>
        <button type="button" class="btn-ghost" @click="confirming = false">{{ t('projects.cancel') }}</button>
        <button type="submit" class="btn-error" :disabled="deleting">{{ deleting ? t('projects.deleteModal.deleting') : t('projects.deleteModal.delete') }}</button>
      </template>
    </AppDialog>
  </div>
</template>

<style scoped>
.pair { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 2px 16px; }
.pair dt { color: var(--color-gray-700); }
.pair dd { font-weight: 600; }
</style>
