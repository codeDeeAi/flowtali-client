<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { Icon } from '@iconify/vue'
import { useAuthStore } from '@/stores/auth'
import { ProjectService } from '@/services/project.service'
import { useNotification } from '@/composables/notification'
import ProjectForm from './ProjectForm.vue'

const router = useRouter()
const { t } = useI18n()
const { notify } = useNotification()
const authStore = useAuthStore()
const orgId = computed(() => authStore.getCurrentOrganization?.id ?? '')

const loading = ref(true)
const saving = ref(false)
const error = ref('')
const clients = ref<{ id: string; name: string; company: string | null }[]>([])
const currencies = ref(['USD', 'EUR', 'GBP', 'CAD', 'AUD', 'NGN'])
const currency = ref('USD')

onMounted(async () => {
  try {
    const { data } = (await ProjectService.draftData(orgId.value)).data
    clients.value = data.clients ?? []
    currencies.value = data.currencies ?? currencies.value
    currency.value = data.default_currency || currency.value
  } catch { /* The form still works without these. */ } finally {
    loading.value = false
  }
})

async function save(payload: Record<string, unknown>) {
  saving.value = true
  error.value = ''
  try {
    const res = await ProjectService.create(orgId.value, payload)
    notify(t('projects.toasts.created'), 'success')
    router.push({ name: 'projects.view', params: { id: res.data.data.id } })
  } catch (err: any) {
    error.value = err?.response?.data?.message ?? t('projects.toasts.createFailed')
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <div class="px-4 sm:px-8 xl:px-10 py-7 sm:py-9 max-w-[1760px] mx-auto text-gray-1000">
    <RouterLink :to="{ name: 'projects' }" class="min-h-11 inline-flex items-center gap-2 text-base font-semibold hover:underline underline-offset-4"><Icon icon="lucide:arrow-left" class="w-5 h-5" aria-hidden="true" />{{ t('projects.title') }}</RouterLink>
    <h1 class="page-title">{{ t('projects.create.title') }}</h1>
    <p class="page-subtitle">{{ t('projects.create.subtitle') }}</p>
    <div v-if="loading" class="mt-7 space-y-5 animate-pulse" aria-hidden="true"><div class="h-72 rounded-xl bg-gray-200" /><div class="h-52 rounded-xl bg-gray-200" /></div>
    <ProjectForm
      v-else :clients="clients" :currencies="currencies" :currency="currency" :saving="saving" :error="error"
      :submit-label="t('projects.createProject')" :saving-label="t('projects.creating')" @save="save" @cancel="router.push({ name: 'projects' })"
    />
  </div>
</template>
