<script setup lang="ts">
/** The project form, for a new project and for changing one. */
import { computed, reactive, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import AppDate from '@/components/form/AppDate.vue'
import AppSelect from '@/components/form/AppSelect.vue'
import SegmentedChoice from '@/components/ui/SegmentedChoice.vue'
import type { IProject } from '@/services/project.service'

const props = defineProps<{
  project?: IProject | null
  clients: { id: string; name: string; company: string | null }[]
  currencies: string[]
  currency: string
  saving: boolean
  error: string
  submitLabel: string
  savingLabel: string
}>()
const emit = defineEmits<{ save: [payload: Record<string, unknown>]; cancel: [] }>()
const { t } = useI18n()

const p = props.project
const form = reactive({
  number: p?.number ?? '', title: p?.title ?? '', description: p?.description ?? '', client_id: p?.client?.id ?? '',
  status: p?.status ?? 'draft', status_tracking: p?.status_tracking ?? 'manual', currency: p?.currency ?? props.currency,
  contract_value: p?.contract_value ?? ('' as number | ''), start_date: p?.start_date ?? '', end_date: p?.end_date ?? '',
})

const tried = ref(false)
const missing = computed(() => ({ number: !form.number.trim(), title: !form.title.trim() }))
const clientOptions = computed(() => [
  { value: '', label: t('projects.noClientAssigned') },
  ...props.clients.map(c => ({ value: c.id, label: c.name, hint: c.company ?? undefined })),
])
const currencyOptions = computed(() => [...new Set([form.currency, ...props.currencies])].filter(Boolean))
const statuses = computed(() => ['draft', 'active', 'on_hold', 'completed', 'cancelled'].map(value => ({ value, label: t(`projects.status.${value}`) })))
const tracking = computed(() => ['manual', 'auto'].map(value => ({ value, label: t(`projects.tracking.${value}`) })))

function submit() {
  tried.value = true
  const first = missing.value.number ? 'project-number' : missing.value.title ? 'project-title' : ''
  if (first) return document.getElementById(first)?.focus()
  emit('save', {
    ...form, number: form.number.trim(), title: form.title.trim(), description: form.description || null, client_id: form.client_id || null,
    contract_value: form.contract_value === '' ? null : form.contract_value, start_date: form.start_date || null, end_date: form.end_date || null,
  })
}
</script>

<template>
  <form class="mt-7 flex flex-col gap-5" novalidate @submit.prevent="submit">
    <section class="panel">
      <div>
        <h2 class="heading">{{ t('projects.sections.identity') }}</h2>
        <p class="hint">{{ t('projects.sections.identityHint') }}</p>
      </div>
      <div class="grid gap-5 sm:grid-cols-3">
        <div>
          <label for="project-number" class="app-label">{{ t('projects.fields.number') }}</label>
          <input id="project-number" v-model="form.number" class="app-inp" maxlength="50" :placeholder="t('projects.placeholders.number')" required :aria-invalid="tried && missing.number" aria-describedby="project-number-error" />
          <p v-if="tried && missing.number" id="project-number-error" class="wrong">{{ t('projects.toasts.numberRequired') }}</p>
        </div>
        <div class="sm:col-span-2">
          <label for="project-title" class="app-label">{{ t('projects.fields.title') }}</label>
          <input id="project-title" v-model="form.title" class="app-inp" maxlength="255" :placeholder="t('projects.placeholders.title')" required :aria-invalid="tried && missing.title" aria-describedby="project-title-error" />
          <p v-if="tried && missing.title" id="project-title-error" class="wrong">{{ t('projects.toasts.titleRequired') }}</p>
        </div>
        <div class="sm:col-span-3">
          <label for="project-client" class="app-label">{{ t('projects.fields.client') }}</label>
          <AppSelect id="project-client" v-model="form.client_id" :options="clientOptions" />
        </div>
        <div class="sm:col-span-3">
          <label for="project-description" class="app-label">{{ t('projects.fields.description') }}</label>
          <textarea id="project-description" v-model="form.description" class="app-inp" rows="4" maxlength="5000" :placeholder="t('projects.placeholders.description')" />
        </div>
      </div>
    </section>

    <section class="panel">
      <div>
        <h2 class="heading">{{ t('projects.sections.status') }}</h2>
        <p class="hint">{{ t('projects.sections.statusHint') }}</p>
      </div>
      <div class="grid gap-5">
        <div>
          <p class="app-label">{{ t('projects.sections.status') }}</p>
          <SegmentedChoice v-model="form.status" :options="statuses" :label="t('projects.sections.status')" />
          <p class="mt-2 text-base text-gray-700">{{ t(`projects.statusDesc.${form.status}`) }}</p>
        </div>
        <div>
          <p class="app-label">{{ t('projects.fields.statusTracking') }}</p>
          <SegmentedChoice v-model="form.status_tracking" :options="tracking" :label="t('projects.fields.statusTracking')" />
          <p class="mt-2 text-base text-gray-700">{{ t(`projects.tracking.${form.status_tracking}Desc`) }}</p>
        </div>
      </div>
    </section>

    <section class="panel">
      <div>
        <h2 class="heading">{{ t('projects.sections.financials') }}</h2>
        <p class="hint">{{ t('projects.sections.financialsHint') }}</p>
      </div>
      <div class="grid gap-5 sm:grid-cols-2">
        <div>
          <label for="project-currency" class="app-label">{{ t('projects.fields.currency') }}</label>
          <AppSelect id="project-currency" v-model="form.currency" :options="currencyOptions" />
        </div>
        <div>
          <label for="project-value" class="app-label">{{ t('projects.fields.contractValue') }}</label>
          <input id="project-value" v-model.number="form.contract_value" type="number" inputmode="decimal" min="0" step="0.01" class="app-inp tabular-nums" placeholder="0.00" />
        </div>
        <div>
          <label for="project-start" class="app-label">{{ t('projects.fields.startDate') }}</label>
          <AppDate id="project-start" v-model="form.start_date" :max="form.end_date" />
        </div>
        <div>
          <label for="project-end" class="app-label">{{ t('projects.fields.endDate') }}</label>
          <AppDate id="project-end" v-model="form.end_date" :min="form.start_date" />
        </div>
      </div>
    </section>

    <div class="flex flex-wrap items-center gap-3">
      <button type="submit" class="btn-primary" :disabled="saving">{{ saving ? savingLabel : submitLabel }}</button>
      <button type="button" class="btn-ghost" @click="$emit('cancel')">{{ t('projects.cancel') }}</button>
      <p v-if="error" role="alert" class="text-base font-semibold text-[var(--color-late)]">{{ error }}</p>
    </div>
  </form>
</template>

<style scoped>
.panel { display: grid; gap: 20px 40px; padding: 20px; border-radius: var(--radius-xl); background: var(--color-gray-200); }
.panel > * { min-width: 0; }
.heading { font-size: 22px; line-height: 1.2; font-weight: 800; letter-spacing: -0.02em; }
.hint { margin-top: 6px; font-size: 16px; color: var(--color-gray-700); text-wrap: pretty; }
.wrong { margin-top: 6px; font-size: 15px; font-weight: 600; color: var(--color-late); }
@media (min-width: 640px) { .panel { padding: 28px; } }
@media (min-width: 1280px) { .panel { grid-template-columns: 280px minmax(0, 1fr); } }
</style>
