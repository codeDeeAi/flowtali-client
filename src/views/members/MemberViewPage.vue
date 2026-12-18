<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { Icon } from '@iconify/vue'
import { useAuthStore } from '@/stores/auth'
import { useSubscriptionStore } from '@/stores/subscription'
import { usePermissions } from '@/composables/usePermissions'
import { MemberService } from '@/services/member.service'
import type { IMember, IMemberRole } from '@/types/member.types'
import PersonMark from '@/components/ui/PersonMark.vue'
import SaveRow from '@/views/settings/SaveRow.vue'
import RemoveMemberDialog from './RemoveMemberDialog.vue'
import RoleChoices from './RoleChoices.vue'

const router = useRouter()
const { t, locale } = useI18n()
const { can } = usePermissions()
const authStore = useAuthStore()
const orgId = computed(() => authStore.currentOrganization?.id ?? '')
const onPlan = computed(() => useSubscriptionStore().isBusiness)
const memberId = useRoute().params.id as string

const member = ref<IMember | null>(null)
const roles = ref<IMemberRole[]>([])
const chosen = ref<string[]>([])
const state = ref<'loading' | 'ready' | 'missing' | 'failed'>('loading')
const saving = ref(false)
const saved = ref(false)
const saveFailed = ref(false)
const removing = ref(false)

const mayEdit = computed(() => onPlan.value && can('members.update'))
const mayRemove = computed(() => !!member.value && !member.value.is_owner && onPlan.value && can('members.remove'))
const joined = computed(() => member.value && new Date(member.value.created_at).toLocaleDateString(locale.value, { day: 'numeric', month: 'long', year: 'numeric' }))

async function load() {
  state.value = 'loading'
  try {
    const [found, form] = await Promise.all([MemberService.get(orgId.value, memberId), MemberService.formData(orgId.value)])
    member.value = found.data.data
    roles.value = form.data.data.roles
    chosen.value = member.value.roles.map(r => r.id)
    state.value = 'ready'
  } catch (e) {
    state.value = (e as { response?: { status?: number } }).response?.status === 404 ? 'missing' : 'failed'
  }
}
onMounted(load)

async function save() {
  saving.value = true
  saved.value = saveFailed.value = false
  try {
    member.value = (await MemberService.updateRoles(orgId.value, memberId, { role_ids: chosen.value })).data.data
    saved.value = true
  } catch {
    saveFailed.value = true
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <div class="px-4 sm:px-8 xl:px-10 py-7 sm:py-9 max-w-[1760px] mx-auto text-gray-1000">
    <RouterLink :to="{ name: 'members' }" class="min-h-11 inline-flex items-center gap-2 text-base font-semibold hover:underline underline-offset-4"><Icon icon="lucide:arrow-left" class="w-5 h-5" aria-hidden="true" />{{ t('members.title') }}</RouterLink>

    <div v-if="state === 'loading'" class="mt-2 space-y-5 animate-pulse" aria-hidden="true"><div class="h-16 w-1/2 rounded-sm bg-gray-200" /><div class="h-64 rounded-xl bg-gray-200" /></div>
    <div v-else-if="state !== 'ready' || !member" role="alert" class="mt-4">
      <h1 class="page-title">{{ t(state === 'missing' ? 'members.view.notFound' : 'members.toasts.loadOneFailed') }}</h1>
      <button v-if="state === 'failed'" type="button" class="btn-ghost mt-5" @click="load">{{ t('members.retry') }}</button>
    </div>

    <template v-else>
      <header class="mt-1 flex flex-wrap items-center gap-5">
        <PersonMark :name="member.user?.full_name" :photo="member.user?.profile_photo" class="!w-[72px] !h-[72px] !text-2xl" />
        <div class="min-w-0 flex-1 basis-60">
          <h1 class="page-title break-words">{{ member.user?.full_name }}</h1>
          <p class="mt-1 text-base break-all">{{ member.user?.email }}</p>
          <p class="text-base text-gray-700">{{ t('members.view.memberSince', { date: joined }) }}<template v-if="!member.is_active">, {{ t('members.inactive') }}</template></p>
        </div>
        <button v-if="mayRemove" type="button" class="btn-ghost" @click="removing = true">{{ t('members.remove') }}</button>
      </header>

      <form class="panel mt-7" @submit.prevent="save">
        <div>
          <h2 class="text-[22px] leading-tight font-extrabold tracking-tight">{{ t('members.view.rolesStat') }}</h2>
          <p class="mt-1.5 text-base text-gray-700 text-pretty">{{ t('members.view.rolesHint') }}</p>
        </div>
        <p v-if="member.is_owner" class="flex items-center gap-3 text-base"><Icon icon="lucide:key-round" class="w-5 h-5 shrink-0" aria-hidden="true" />{{ t('members.view.ownerDesc') }}</p>
        <p v-else-if="!roles.length" class="text-base text-gray-700">{{ t('members.addModal.noRolesAvailable') }}</p>
        <div v-else>
          <RoleChoices v-model="chosen" :roles="roles" :disabled="!mayEdit" @change="saved = false" />
          <SaveRow v-if="mayEdit" class="mt-5" :label="t('members.view.saveRoles')" :saving="saving" :saved="saved" :failed="saveFailed" />
        </div>
      </form>
    </template>

    <RemoveMemberDialog v-model="removing" :member="member" @removed="router.push({ name: 'members' })" />
  </div>
</template>

<style scoped>
.panel { display: grid; gap: 20px 40px; padding: 20px; border-radius: var(--radius-xl); background: var(--color-gray-200); }
@media (min-width: 640px) { .panel { padding: 28px; } }
@media (min-width: 1280px) { .panel { grid-template-columns: 280px minmax(0, 1fr); } }
</style>
