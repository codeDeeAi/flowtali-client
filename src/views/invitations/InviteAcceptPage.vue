<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { ref, onMounted, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Icon } from '@iconify/vue'
import { MemberService } from '@/services/member.service.ts'
import { useAuthStore } from '@/stores/auth.ts'
import type { IInvitation } from '@/types/member.types'
import type { ILoginData } from '@/types/auth.types'

const { t } = useI18n()
const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()

const token = computed(() => String(route.query.token ?? ''))
const invitation = ref<IInvitation | null>(null)
const isLoading = ref(true)
const loadError = ref('')
const isAccepting = ref(false)
const acceptError = ref('')
const accepted = ref(false)

const isLoggedIn = computed(() => authStore.isLoggedIn)

const loadInvitation = async () => {
  if (!token.value) {
    loadError.value = t('auth.invite.noToken')
    isLoading.value = false
    return
  }

  isLoading.value = true
  loadError.value = ''
  try {
    const res = await MemberService.getInvitation(token.value)
    invitation.value = res.data.data
  } catch (e: unknown) {
    const err = e as { response?: { data?: { message?: string } } }
    loadError.value = err?.response?.data?.message ?? t('auth.invite.loadFailed')
  } finally {
    isLoading.value = false
  }
}

const handleAccept = async () => {
  if (!token.value) return
  isAccepting.value = true
  acceptError.value = ''
  try {
    const res = await MemberService.acceptInvitation(token.value)
    const loginData: ILoginData = res.data.data
    authStore.setAuthData(loginData)
    accepted.value = true
    setTimeout(() => {
      router.push({ name: 'dashboard' })
    }, 1500)
  } catch (e: unknown) {
    const err = e as { response?: { data?: { message?: string } } }
    acceptError.value = err?.response?.data?.message ?? t('auth.invite.acceptFailed')
  } finally {
    isAccepting.value = false
  }
}

const goToSignIn = () => {
  const redirect = `/invitations/accept?token=${token.value}`
  router.push({ name: 'signin', query: { redirect } })
}

const goToSignUp = () => {
  router.push({ name: 'signup', query: { invitation_token: token.value } })
}

onMounted(() => {
  loadInvitation()
})
</script>

<template>
  <div class="desk min-h-dvh flex flex-col items-center justify-center px-4 py-10">
    <div class="auth-card text-gray-1000 w-full max-w-[480px] p-6 sm:p-9 relative text-center">

      <!-- Loading -->
      <div v-if="isLoading" class="py-8">
        <Icon icon="lucide:loader-2" class="w-10 h-10 text-green-700 mx-auto mb-4 animate-spin" />
        <p class="text-gray-700">{{ t('auth.invite.loading') }}</p>
      </div>

      <!-- Load Error -->
      <div v-else-if="loadError" class="py-4">
        <div class="w-16 h-16 rounded-full bg-red-50 border border-red-200 flex items-center justify-center mx-auto mb-5">
          <Icon icon="lucide:mail-x" class="w-7 h-7 text-red-700" />
        </div>
        <h2 class="text-3xl font-extrabold tracking-tight text-gray-1000 mb-2">{{ t('auth.invite.invalidTitle') }}</h2>
        <p class="text-gray-900 text-sm mb-6">{{ loadError }}</p>
        <router-link :to="{ name: isLoggedIn ? 'dashboard' : 'signin' }" class="btn-primary">
          {{ isLoggedIn ? t('auth.invite.goHome') : t('auth.common.signIn') }}
        </router-link>
      </div>

      <!-- Accepted -->
      <div v-else-if="accepted" class="py-4">
        <div class="w-16 h-16 rounded-full bg-green-100 border border-green-400 flex items-center justify-center mx-auto mb-5">
          <Icon icon="lucide:check-circle" class="w-8 h-8 text-green-700" />
        </div>
        <h2 class="text-3xl font-extrabold tracking-tight text-gray-1000 mb-2">{{ t('auth.invite.acceptedTitle') }}</h2>
        <i18n-t scope="global" keypath="auth.invite.acceptedText" tag="p" class="text-gray-900 text-base">
          <template #organization><strong class="text-gray-1000">{{ invitation?.organization?.name }}</strong></template>
        </i18n-t>
      </div>

      <!-- Invitation details -->
      <div v-else-if="invitation" class="py-2">
        <!-- Org logo / avatar -->
        <div class="w-16 h-16 rounded-full bg-green-100 border border-green-400 flex items-center justify-center mx-auto mb-5">
          <img v-if="invitation.organization?.logo" :src="invitation.organization.logo" :alt="invitation.organization?.name" class="w-16 h-16 rounded-full object-cover" />
          <Icon v-else icon="lucide:building-2" class="w-8 h-8 text-green-700" />
        </div>

        <h2 class="text-3xl font-extrabold tracking-tight text-gray-1000 mb-2">{{ t('auth.invite.title') }}</h2>

        <i18n-t scope="global" keypath="auth.invite.invitedBy" tag="p" class="text-gray-900 text-base mb-1">
          <template #name><span class="text-gray-1000 font-semibold">{{ invitation.invited_by?.name ?? t('auth.invite.someone') }}</span></template>
        </i18n-t>
        <p class="text-gray-1000 font-bold text-xl mb-2">{{ invitation.organization?.name }}</p>

        <p v-if="invitation.role_ids.length" class="text-sm text-gray-700 mb-6">
          {{ t('auth.invite.roles', { count: invitation.role_ids.length }, invitation.role_ids.length) }}
        </p>
        <p v-else class="text-sm text-gray-700 mb-6">{{ t('auth.invite.noRoles') }}</p>

        <!-- Accept error -->
        <div v-if="acceptError" class="mb-4 p-3 rounded-2xl bg-red-50 border border-red-200 text-red-800 text-sm text-left">
          {{ acceptError }}
        </div>

        <!-- Logged in: accept button -->
        <div v-if="isLoggedIn" class="space-y-3">
          <button
            @click="handleAccept"
            :disabled="isAccepting"
            class="btn-primary w-full"
          >
            <Icon v-if="isAccepting" icon="lucide:loader-2" class="w-4 h-4 animate-spin" />
            {{ isAccepting ? t('auth.invite.accepting') : t('auth.invite.accept') }}
          </button>
          <p class="text-sm text-gray-700">
            {{ t('auth.invite.acceptingAs', { name: `${authStore.user?.first_name ?? ''} ${authStore.user?.last_name ?? ''}`.trim() }) }}
          </p>
        </div>

        <!-- Not logged in: sign in / create account -->
        <div v-else class="space-y-3">
          <button
            @click="goToSignIn"
            class="btn-primary w-full"
          >
            {{ t('auth.invite.signInToAccept') }}
          </button>
          <button
            @click="goToSignUp"
            class="btn-ghost w-full"
          >
            {{ t('auth.invite.createAndJoin') }}
          </button>
          <p class="text-sm text-gray-700">
            {{ t('auth.invite.sentTo', { email: invitation.email }) }}
          </p>
        </div>
      </div>

    </div>
  </div>
</template>
