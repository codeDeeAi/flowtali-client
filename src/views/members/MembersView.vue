<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { Icon } from '@iconify/vue'
import { useAuthStore } from '@/stores/auth'
import { useSubscriptionStore } from '@/stores/subscription'
import { usePermissions } from '@/composables/usePermissions'
import { useNotification } from '@/composables/notification'
import { MemberService } from '@/services/member.service'
import type { IInvitation, IMember, IMemberRole } from '@/types/member.types'
import AppDialog from '@/components/ui/AppDialog.vue'
import Pagination from '@/components/ui/Pagination.vue'
import PersonMark from '@/components/ui/PersonMark.vue'
import RemoveMemberDialog from './RemoveMemberDialog.vue'
import RoleChoices from './RoleChoices.vue'

const { t, locale } = useI18n()
const { can } = usePermissions()
const { notify } = useNotification()
const authStore = useAuthStore()
const orgId = computed(() => authStore.currentOrganization?.id ?? '')
const onPlan = computed(() => useSubscriptionStore().isBusiness)

const PER_PAGE = 10
const members = ref<IMember[]>([])
const roles = ref<IMemberRole[]>([])
const invitations = ref<IInvitation[]>([])
const search = ref('')
const page = ref(1)
const total = ref(0)
const loading = ref(true)
const failed = ref(false)

const messageOf = (e: unknown, fallback: string) => (e as { response?: { data?: { message?: string } } }).response?.data?.message ?? t(fallback)
const roleNames = (m: IMember) => (m.is_owner ? t('members.owner') : m.roles.map(r => r.name).join(', ') || t('members.noRole'))
const day = (iso: string) => new Date(iso).toLocaleDateString(locale.value, { day: 'numeric', month: 'short', year: 'numeric' })

let latest = 0
async function load() {
  if (!orgId.value) return
  const mine = ++latest
  loading.value = true
  failed.value = false
  try {
    const { data } = (await MemberService.list(orgId.value, { search: search.value.trim() || undefined, page: page.value, per_page: PER_PAGE })).data
    if (mine !== latest) return
    members.value = data.data
    total.value = data.total
    // The last person on the last page was removed.
    if (!data.data.length && page.value > 1) page.value--
  } catch {
    if (mine === latest) failed.value = true
  } finally {
    if (mine === latest) loading.value = false
  }
}
async function loadInvitations() {
  try { invitations.value = (await MemberService.listInvitations(orgId.value)).data.data } catch { /* The members still show. */ }
}
async function loadRoles() {
  try { roles.value = (await MemberService.formData(orgId.value)).data.data.roles } catch { /* Roles can be given later. */ }
}

let timer: ReturnType<typeof setTimeout>
watch(search, () => {
  clearTimeout(timer)
  timer = setTimeout(() => (page.value === 1 ? load() : (page.value = 1)), 300)
})
watch(page, load)
onMounted(() => { load(); loadInvitations(); loadRoles() })
onBeforeUnmount(() => clearTimeout(timer))

// Invite
const inviting = ref(false)
const sending = ref(false)
const inviteError = ref('')
const invite = reactive({ email: '', role_ids: [] as string[] })
function startInvite() {
  Object.assign(invite, { email: '', role_ids: [] })
  inviteError.value = ''
  inviting.value = true
  loadRoles()
}
async function sendInvite() {
  if (sending.value) return
  if (!/^\S+@\S+\.\S+$/.test(invite.email.trim())) { inviteError.value = t('members.addModal.emailRequired'); return }
  sending.value = true
  inviteError.value = ''
  try {
    await MemberService.invite(orgId.value, { email: invite.email.trim(), role_ids: invite.role_ids })
    inviting.value = false
    notify(t('members.toasts.inviteSent'), 'success')
    await loadInvitations()
  } catch (e) {
    inviteError.value = messageOf(e, 'members.toasts.inviteFailed')
  } finally {
    sending.value = false
  }
}
const cancelling = ref('')
async function cancelInvite(inv: IInvitation) {
  cancelling.value = inv.id
  try {
    await MemberService.cancelInvitation(orgId.value, inv.id)
    notify(t('members.toasts.inviteCancelled'), 'success')
    await loadInvitations()
  } catch (e) {
    notify(messageOf(e, 'members.toasts.inviteCancelFailed'), 'error')
  } finally {
    cancelling.value = ''
  }
}
const invitedAs = (inv: IInvitation) =>
  inv.role_ids.map(id => roles.value.find(r => r.id === id)?.name).filter(Boolean).join(', ') || t('members.noRole')

// Remove
const removing = ref(false)
const leaving = ref<IMember | null>(null)
function startRemove(m: IMember) {
  leaving.value = m
  removing.value = true
}
const canRemove = (m: IMember) => !m.is_owner && onPlan.value && can('members.remove')
</script>

<template>
  <div class="px-4 sm:px-8 xl:px-10 py-7 sm:py-9 max-w-[1760px] mx-auto text-gray-1000">
    <header class="flex flex-wrap items-start justify-between gap-5">
      <div>
        <h1 class="page-title">{{ t('members.title') }}</h1>
        <p class="page-subtitle">{{ t('members.subtitle') }}</p>
      </div>
      <template v-if="can('members.invite')">
        <button v-if="onPlan" type="button" class="btn-primary" @click="startInvite"><Icon icon="lucide:plus" class="w-5 h-5" aria-hidden="true" />{{ t('members.add') }}</button>
        <RouterLink v-else :to="{ name: 'billing' }" class="btn-ghost">{{ t('members.upgradeToInvite') }}</RouterLink>
      </template>
    </header>

    <div class="mt-7 relative w-full sm:w-96">
      <Icon icon="lucide:search" class="absolute left-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-700 pointer-events-none" aria-hidden="true" />
      <input v-model="search" type="search" class="app-inp !pl-11" :placeholder="t('members.search')" :aria-label="t('members.search')" />
    </div>

    <div class="mt-6 grid gap-5 items-start grid-cols-[minmax(0,1fr)]" :class="{ 'xl:grid-cols-[minmax(0,1fr)_400px]': invitations.length }">
      <div class="min-w-0">
        <div v-if="failed" role="alert" class="flex flex-wrap items-center gap-4">
          <p class="text-base">{{ t('members.toasts.loadFailed') }}</p>
          <button type="button" class="btn-ghost" @click="load">{{ t('members.retry') }}</button>
        </div>
        <div v-else-if="loading && !members.length" class="space-y-3 animate-pulse" aria-hidden="true"><div v-for="n in 4" :key="n" class="h-16 rounded-lg bg-gray-200" /></div>
        <div v-else-if="!members.length" class="rounded-xl bg-gray-200 px-6 py-14 text-center">
          <h2 class="text-[22px] font-extrabold tracking-tight">{{ t('members.emptyTitle') }}</h2>
          <p class="mt-1 text-base text-gray-700">{{ t('members.emptySearchHint') }}</p>
        </div>

        <div v-else class="rounded-xl bg-gray-200 px-2 py-2 sm:px-4 transition-opacity" :class="{ 'opacity-60': loading }" :aria-busy="loading">
          <table class="w-full text-base">
            <thead class="max-md:sr-only">
              <tr class="text-left text-gray-700">
                <th scope="col" class="cell font-medium">{{ t('members.table.member') }}</th>
                <th scope="col" class="cell font-medium">{{ t('members.table.role') }}</th>
                <th scope="col" class="cell font-medium max-md:hidden">{{ t('members.table.joined') }}</th>
                <th scope="col" class="cell"><span class="sr-only">{{ t('members.table.actions') }}</span></th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="m in members" :key="m.id" class="row">
                <th scope="row" class="cell text-left font-normal">
                  <span class="flex items-center gap-3">
                    <PersonMark :name="m.user?.full_name" :photo="m.user?.profile_photo" />
                    <span class="min-w-0">
                      <RouterLink :to="{ name: 'members.view', params: { id: m.id } }" class="cover font-bold">{{ m.user?.full_name }}</RouterLink>
                      <span class="block text-gray-700 break-all">{{ m.user?.email }}</span>
                      <span class="md:hidden block">{{ roleNames(m) }}</span>
                      <span v-if="!m.is_active" class="block font-semibold">{{ t('members.inactive') }}</span>
                    </span>
                  </span>
                </th>
                <td class="cell max-md:hidden" :class="{ 'text-gray-700': !m.is_owner && !m.roles.length }">{{ roleNames(m) }}</td>
                <td class="cell max-md:hidden text-gray-700 whitespace-nowrap">{{ day(m.created_at) }}</td>
                <td class="cell text-right">
                  <button v-if="canRemove(m)" type="button" class="relative z-1 inline-grid place-items-center w-11 h-11 rounded-full hover:bg-gray-400" :aria-label="t('members.removeModal.title', { name: m.user?.full_name })" :title="t('members.remove')" @click="startRemove(m)"><Icon icon="lucide:user-minus" class="w-5 h-5" aria-hidden="true" /></button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <Pagination v-if="!failed && total > PER_PAGE" v-model="page" class="mt-5" :total="total" :per-page="PER_PAGE" />
      </div>

      <section v-if="invitations.length" class="rounded-xl bg-gray-200 p-5 sm:p-7" aria-labelledby="invitations">
        <h2 id="invitations" class="text-[22px] font-extrabold tracking-tight">{{ t('members.pendingTitle') }}</h2>
        <ul class="mt-2">
          <li v-for="inv in invitations" :key="inv.id" class="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-3 text-base">
            <div class="min-w-0"><p class="font-bold break-all">{{ inv.email }}</p><p>{{ invitedAs(inv) }}</p><p class="text-sm text-gray-700">{{ t('members.expires', { date: day(inv.expires_at) }) }}</p></div>
            <button v-if="can('members.invite')" type="button" class="btn-ghost" :disabled="cancelling === inv.id" @click="cancelInvite(inv)">{{ t('members.cancelInvite') }}</button>
          </li>
        </ul>
      </section>
    </div>

    <AppDialog v-model="inviting" :title="t('members.addModal.title')" :text="t('members.addModal.subtitle')" @submit="sendInvite">
      <label for="invite-email" class="app-label">{{ t('members.addModal.email') }}</label>
      <input id="invite-email" v-model="invite.email" type="email" class="app-inp" autocomplete="off" :placeholder="t('members.addModal.emailPlaceholder')" required :aria-invalid="!!inviteError" aria-describedby="invite-error" />
      <p v-if="inviteError" id="invite-error" role="alert" class="mt-1.5 text-[15px] font-semibold text-[var(--color-late)]">{{ inviteError }}</p>
      <fieldset class="mt-5">
        <legend class="app-label">{{ t('members.addModal.assignRoles') }}</legend>
        <RoleChoices v-if="roles.length" v-model="invite.role_ids" :roles="roles" class="max-h-64 overflow-y-auto" />
        <p v-else class="text-base text-gray-700">{{ t('members.addModal.noRolesAvailable') }}</p>
      </fieldset>
      <template #actions>
        <button type="button" class="btn-ghost" @click="inviting = false">{{ t('members.cancel') }}</button>
        <button type="submit" class="btn-primary" :disabled="sending">{{ sending ? t('members.addModal.sending') : t('members.addModal.sendInvite') }}</button>
      </template>
    </AppDialog>

    <RemoveMemberDialog v-model="removing" :member="leaving" @removed="load" />
  </div>
</template>

<style scoped>
.cell { padding: 12px; }
.row { position: relative; border-top: 1px solid var(--color-gray-400); }
.row:hover { background: var(--color-gray-300); }
.cover::after { content: ''; position: absolute; inset: 0; }
@media (max-width: 767px) { .row:first-child { border-top: 0; } }
</style>
