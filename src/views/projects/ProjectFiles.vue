<script setup lang="ts">
/** Links to files kept elsewhere. */
import { onMounted, reactive, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { Icon } from '@iconify/vue'
import { usePermissions } from '@/composables/usePermissions'
import { useNotification } from '@/composables/notification'
import { ProjectService, type IProjectFile } from '@/services/project.service'
import AppDialog from '@/components/ui/AppDialog.vue'

const props = defineProps<{ orgId: string; projectId: string }>()
const { t } = useI18n()
const { can } = usePermissions()
const { notify } = useNotification()

const files = ref<IProjectFile[]>([])
const failed = ref(false)
const adding = ref(false)
const saving = ref(false)
const removing = ref('')
const error = ref('')
const form = reactive({ name: '', url: '' })

const address = (url: string) => (/^https?:\/\//i.test(url) ? url : `https://${url}`)
function site(url: string) {
  try { return new URL(address(url)).hostname.replace(/^www\./, '') } catch { return url }
}

async function load() {
  failed.value = false
  try { files.value = (await ProjectService.listFiles(props.orgId, props.projectId)).data.data } catch { failed.value = true }
}
onMounted(load)

function start() {
  Object.assign(form, { name: '', url: '' })
  error.value = ''
  adding.value = true
}
async function add() {
  if (!form.name.trim() || !form.url.trim()) { error.value = t('projects.toasts.nameUrlRequired'); return }
  saving.value = true
  error.value = ''
  try {
    await ProjectService.addFile(props.orgId, props.projectId, { name: form.name.trim(), type: 'url', url: address(form.url.trim()) })
    adding.value = false
    await load()
  } catch (err: any) {
    error.value = err?.response?.data?.message ?? t('projects.toasts.fileAddFailed')
  } finally {
    saving.value = false
  }
}
async function remove(file: IProjectFile) {
  removing.value = file.id
  try {
    await ProjectService.deleteFile(props.orgId, props.projectId, file.id)
    files.value = files.value.filter(f => f.id !== file.id)
    notify(t('projects.toasts.fileRemoved'), 'success')
  } catch {
    notify(t('projects.toasts.fileRemoveFailed'), 'error')
  } finally {
    removing.value = ''
  }
}
</script>

<template>
  <section class="rounded-xl bg-gray-200 p-5 sm:p-7" aria-labelledby="project-files">
    <h2 id="project-files" class="text-[22px] font-extrabold tracking-tight">{{ t('projects.tabs.files') }}</h2>
    <p v-if="failed" role="alert" class="mt-3 flex flex-wrap items-center gap-3 text-base">{{ t('projects.filesFailed') }}<button type="button" class="btn-ghost" @click="load">{{ t('projects.retry') }}</button></p>
    <p v-else-if="!files.length" class="mt-2 text-base text-gray-700">{{ t('projects.linked.files') }}</p>
    <ul v-else class="mt-2">
      <li v-for="f in files" :key="f.id" class="flex items-center gap-2">
        <a :href="address(f.url)" target="_blank" rel="noopener noreferrer" class="group min-w-0 flex-1 flex items-center gap-3 min-h-14 text-base">
          <Icon icon="lucide:external-link" class="w-5 h-5 shrink-0" aria-hidden="true" />
          <span class="min-w-0"><b class="block truncate group-hover:underline underline-offset-4">{{ f.name }}</b><span class="block truncate text-sm text-gray-700">{{ site(f.url) }}</span></span>
        </a>
        <button
          v-if="can('projects.update')" type="button" class="grid place-items-center w-11 h-11 shrink-0 rounded-full hover:bg-gray-300 disabled:opacity-50"
          :disabled="removing === f.id" :aria-label="t('projects.removeFile', { name: f.name })" @click="remove(f)"
        ><Icon icon="lucide:trash-2" class="w-5 h-5" aria-hidden="true" /></button>
      </li>
    </ul>
    <button v-if="can('projects.update')" type="button" class="btn-ghost mt-4" @click="start">{{ t('projects.fileModal.title') }}</button>

    <AppDialog v-model="adding" :title="t('projects.fileModal.title')" :text="t('projects.fileModal.text')" @submit="add">
      <div class="grid gap-5">
        <div><label for="file-name" class="app-label">{{ t('projects.fileModal.name') }}</label><input id="file-name" v-model="form.name" class="app-inp" maxlength="255" required /></div>
        <div><label for="file-url" class="app-label">{{ t('projects.fileModal.linkUrl') }}</label><input id="file-url" v-model="form.url" type="url" inputmode="url" class="app-inp" placeholder="https://" maxlength="2000" required /></div>
        <p v-if="error" role="alert" class="text-base font-semibold text-[var(--color-late)]">{{ error }}</p>
      </div>
      <template #actions>
        <button type="button" class="btn-ghost" @click="adding = false">{{ t('projects.cancel') }}</button>
        <button type="submit" class="btn-primary" :disabled="saving">{{ saving ? t('projects.fileModal.adding') : t('projects.fileModal.add') }}</button>
      </template>
    </AppDialog>
  </section>
</template>
