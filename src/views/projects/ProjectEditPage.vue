<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { Icon } from '@iconify/vue'
import { useAuthStore } from '@/stores/auth'
import { ProjectService, type IProject } from '@/services/project.service'
import { useNotification } from '@/composables/notification'
import ProjectForm from './ProjectForm.vue'

const router = useRouter()
const { t } = useI18n()
const { notify } = useNotification()
const authStore = useAuthStore()
const orgId = computed(() => authStore.getCurrentOrganization?.id ?? '')
const projectId = useRoute().params.id as string
const back = { name: 'projects.view', params: { id: projectId } }

const project = ref<IProject | null>(null)
const clients = ref<{ id: string; name: string; company: string | null }[]>([])
const currencies = ref<string[]>([])
const saving = ref(false)
const error = ref('')

onMounted(async () => {
  try {
    const [found, draft] = await Promise.all([ProjectService.get(orgId.value, projectId), ProjectService.draftData(orgId.value).catch(() => null)])
    const now = found.data.data
    clients.value = draft?.data.data.clients ?? []
    // Keep the current client choosable even if the list couldn't be loaded.
    if (now.client && !clients.value.some(c => c.id === now.client!.id)) clients.value.unshift(now.client)
    currencies.value = draft?.data.data.currencies ?? []
    project.value = now
  } catch (err: any) {
    notify(t(err?.response?.status === 404 ? 'projects.toasts.notFound' : 'projects.toasts.loadFailed'), 'error')
    router.push({ name: 'projects' })
  }
})

async function save(payload: Record<string, unknown>) {
  saving.value = true
  error.value = ''
  try {
    await ProjectService.update(orgId.value, projectId, payload)
    notify(t('projects.toasts.updated'), 'success')
    router.push(back)
  } catch (err: any) {
    error.value = err?.response?.data?.message ?? t('projects.toasts.updateFailed')
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <div class="px-4 sm:px-8 xl:px-10 py-7 sm:py-9 max-w-[1760px] mx-auto text-gray-1000">
    <RouterLink :to="back" class="min-h-11 inline-flex items-center gap-2 text-base font-semibold hover:underline underline-offset-4"><Icon icon="lucide:arrow-left" class="w-5 h-5" aria-hidden="true" />{{ project?.title ?? t('projects.title') }}</RouterLink>
    <h1 class="page-title">{{ t('projects.edit.title') }}</h1>
    <div v-if="!project" class="mt-7 space-y-5 animate-pulse" aria-hidden="true"><div class="h-72 rounded-xl bg-gray-200" /><div class="h-52 rounded-xl bg-gray-200" /></div>
    <ProjectForm
      v-else :project="project" :clients="clients" :currencies="currencies" :currency="project.currency" :saving="saving" :error="error"
      :submit-label="t('projects.saveChanges')" :saving-label="t('projects.saving')" @save="save" @cancel="router.push(back)"
    />
  </div>
</template>
