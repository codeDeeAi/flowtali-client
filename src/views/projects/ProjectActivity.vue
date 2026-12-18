<script setup lang="ts">
/** What has happened on a project, with the team's own notes. */
import { onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { Icon } from '@iconify/vue'
import { usePermissions } from '@/composables/usePermissions'
import { ProjectService, type IProjectActivity } from '@/services/project.service'

const props = defineProps<{ orgId: string; projectId: string }>()
const { t, locale } = useI18n()
const { can } = usePermissions()

const items = ref<IProjectActivity[]>([])
const page = ref(0)
const last = ref(1)
const loading = ref(false)
const failed = ref(false)
const note = ref('')
const saving = ref(false)
const noteFailed = ref(false)

const ICON: Record<string, string> = {
  project_created: 'lucide:folder-plus', status_changed: 'lucide:refresh-cw', note: 'lucide:message-square',
  invoice_linked: 'lucide:file-text', invoice_unlinked: 'lucide:unlink', receipt_linked: 'lucide:receipt-text',
  receipt_unlinked: 'lucide:unlink', letterhead_linked: 'lucide:mail', letterhead_unlinked: 'lucide:unlink',
}

async function load(next = 1) {
  loading.value = true
  failed.value = false
  try {
    const { data } = (await ProjectService.listActivities(props.orgId, props.projectId, { per_page: 10, page: next })).data
    items.value = next === 1 ? data.data : [...items.value, ...data.data]
    page.value = next
    last.value = data.last_page
  } catch {
    failed.value = true
  } finally {
    loading.value = false
  }
}
onMounted(() => load())
defineExpose({ reload: () => load() })

async function add() {
  if (!note.value.trim() || saving.value) return
  saving.value = true
  noteFailed.value = false
  try {
    await ProjectService.addNote(props.orgId, props.projectId, note.value.trim())
    note.value = ''
    await load()
  } catch {
    noteFailed.value = true
  } finally {
    saving.value = false
  }
}
const when = (iso: string) => new Date(iso).toLocaleString(locale.value, { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })
</script>

<template>
  <section class="rounded-xl bg-gray-200 p-5 sm:p-7" aria-labelledby="project-activity">
    <h2 id="project-activity" class="text-[22px] font-extrabold tracking-tight">{{ t('projects.tabs.activity') }}</h2>

    <form v-if="can('projects.update')" class="mt-4" @submit.prevent="add">
      <label for="project-note" class="app-label">{{ t('projects.notes.add') }}</label>
      <textarea id="project-note" v-model="note" class="app-inp" rows="2" maxlength="5000" :placeholder="t('projects.notes.placeholder')" />
      <div class="mt-3 flex flex-wrap items-center gap-3">
        <button type="submit" class="btn-ghost" :disabled="saving || !note.trim()">{{ saving ? t('projects.saving') : t('projects.notes.addBtn') }}</button>
        <p v-if="noteFailed" role="alert" class="text-base font-semibold text-[var(--color-late)]">{{ t('projects.toasts.noteAddFailed') }}</p>
      </div>
    </form>

    <ol v-if="items.length" class="mt-6 grid gap-5">
      <li v-for="a in items" :key="a.id" class="flex gap-3.5 text-base">
        <Icon :icon="ICON[a.type] ?? 'lucide:circle'" class="mt-0.5 w-5 h-5 shrink-0 text-gray-700" aria-hidden="true" />
        <div class="min-w-0">
          <p class="font-semibold break-words">{{ a.title }}</p>
          <p v-if="a.body" class="whitespace-pre-line break-words">{{ a.body }}</p>
          <p class="text-sm text-gray-700">{{ a.user ? t('projects.by', { name: a.user.name, when: when(a.created_at) }) : when(a.created_at) }}</p>
        </div>
      </li>
    </ol>
    <p v-else-if="!loading && !failed" class="mt-5 text-base text-gray-700">{{ t('projects.linked.activity') }}</p>
    <p v-if="failed" role="alert" class="mt-5 flex flex-wrap items-center gap-3 text-base">{{ t('projects.activityFailed') }}<button type="button" class="btn-ghost" @click="load(page + 1)">{{ t('projects.retry') }}</button></p>
    <button v-else-if="page < last && items.length" type="button" class="btn-ghost mt-5" :disabled="loading" @click="load(page + 1)">{{ t('projects.older') }}</button>
  </section>
</template>
