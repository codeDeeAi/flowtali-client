<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { ref, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useLoaders } from '@/composables/loaders'
import { useFormErrors } from '@/composables/formErrors'
import { AuthService } from '@/services/auth.service'
import InputField from '@/components/form/InputField.vue'

const { t } = useI18n()
const route = useRoute()
const router = useRouter()
const { initLoaders, setLoader, getLoader } = useLoaders()
const { getError, setError, clearAllErrors } = useFormErrors()

const state = ref<'verifying' | 'success' | 'error' | 'resend'>('verifying')
const resendEmail = ref('')
const resendSent = ref(false)

initLoaders({ isVerifying: false, isResending: false })

const verify = async (userId: string, token: string) => {
  clearAllErrors()
  setLoader('isVerifying', true)
  state.value = 'verifying'

  try {
    await AuthService.verifyEmail(userId, token)
    state.value = 'success'

    // Check if there's a pending invitation token stored in sessionStorage
    const pendingInvitationToken = sessionStorage.getItem('pending_invitation_token')
    if (pendingInvitationToken) {
      sessionStorage.removeItem('pending_invitation_token')
      await router.push(`/invitations/accept?token=${pendingInvitationToken}`)
      return
    }
  } catch (err: any) {
    const message = err?.response?.data?.message ?? t('auth.verify.failed')
    setError('general', message)
    state.value = 'error'
  } finally {
    setLoader('isVerifying', false)
  }
}

const handleResend = async () => {
  clearAllErrors()
  if (!resendEmail.value) {
    setError('resend_email', t('auth.validation.emailRequired'))
    return
  }

  setLoader('isResending', true)
  try {
    await AuthService.resendEmailVerification(resendEmail.value)
    resendSent.value = true
  } catch (err: any) {
    const message = err?.response?.data?.message ?? t('auth.common.genericError')
    setError('resend_email', message)
  } finally {
    setLoader('isResending', false)
  }
}

onMounted(() => {
  const userId = String(route.query.user_id ?? '')
  const token = String(route.query.token ?? '')

  if (userId && token) {
    verify(userId, token)
  } else {
    state.value = 'resend'
  }
})
</script>

<template>
  <div class="desk min-h-[calc(100dvh-80px)] flex flex-col items-center justify-center px-4 pt-6 pb-16">
    <div class="auth-card text-gray-1000 w-full max-w-[480px] p-6 sm:p-9 relative text-center">

      <!-- Verifying spinner -->
      <div v-if="state === 'verifying'" class="py-8">
        <svg class="animate-spin w-10 h-10 text-green-700 mx-auto mb-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4" />
        </svg>
        <p class="text-gray-700">{{ t('auth.verify.verifying') }}</p>
      </div>

      <!-- Success -->
      <div v-else-if="state === 'success'" class="py-4">
        <div class="w-16 h-16 rounded-full bg-green-100 border border-green-400 flex items-center justify-center mx-auto mb-5">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
            <polyline points="20 6 9 17 4 12" />
          </svg>
        </div>
        <h2 class="text-3xl font-extrabold tracking-tight text-gray-1000 mb-2">{{ t('auth.verify.doneTitle') }}</h2>
        <p class="text-gray-900 text-sm mb-6">{{ t('auth.verify.doneText') }}</p>
        <router-link :to="{ name: 'signin' }" class="btn-primary">
          {{ t('auth.common.signIn') }}
        </router-link>
      </div>

      <!-- Error (link expired/invalid) -->
      <div v-else-if="state === 'error'" class="py-4">
        <div class="w-16 h-16 rounded-full bg-red-50 border border-red-200 flex items-center justify-center mx-auto mb-5">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="var(--color-red-700)" stroke-width="2.5">
            <circle cx="12" cy="12" r="10" /><line x1="12" y1="8" x2="12" y2="12" /><line x1="12" y1="16" x2="12.01" y2="16" />
          </svg>
        </div>
        <h2 class="text-3xl font-extrabold tracking-tight text-gray-1000 mb-2">{{ t('auth.verify.failedTitle') }}</h2>
        <p class="text-gray-900 text-sm mb-6">{{ getError('general').value }}</p>
        <button class="btn-primary mb-3" @click="state = 'resend'">
          {{ t('auth.verify.resend') }}
        </button>
        <br />
        <router-link :to="{ name: 'signin' }" class="btn-ghost">
          {{ t('auth.common.backToSignin') }}
        </router-link>
      </div>

      <!-- Resend form (no URL params or after error) -->
      <div v-else class="text-left">
        <router-link :to="{ name: 'signin' }" class="flex items-center gap-2 text-gray-700 text-base mb-7 hover:text-gray-1000">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M19 12H5M12 19l-7-7 7-7" />
          </svg>
          {{ t('auth.common.backToSignin') }}
        </router-link>

        <div v-if="!resendSent">
          <h1 class="text-4xl font-extrabold tracking-tight leading-tight text-gray-1000 mb-1">{{ t('auth.verify.title') }}</h1>
          <p class="text-gray-700 text-base mb-7">
            {{ t('auth.verify.subtitle') }}
          </p>

          <form class="flex flex-col gap-4" novalidate @submit.prevent="handleResend">
            <InputField
              v-model="resendEmail"
              :label-text="t('auth.emailAddress')"
              type="email"
              :error="getError('resend_email').value || ''"
              input-classes=""
              autocomplete="email"
              placeholder="you@example.com"
            />
            <button
              type="submit"
              class="btn-primary w-full"
              :disabled="getLoader('isResending')"
            >
              <span v-if="!getLoader('isResending')">{{ t('auth.verify.resend') }}</span>
              <span v-else class="flex items-center justify-center gap-2">
                <svg class="animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4" />
                </svg>
                {{ t('auth.common.sending') }}
              </span>
            </button>
          </form>
        </div>

        <div v-else class="text-center py-4">
          <div class="w-16 h-16 rounded-full bg-green-100 border border-green-400 flex items-center justify-center mx-auto mb-5">
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
              <polyline points="22,6 12,13 2,6" />
            </svg>
          </div>
          <h2 class="text-3xl font-extrabold tracking-tight text-gray-1000 mb-2">{{ t('auth.common.checkEmail') }}</h2>
          <i18n-t scope="global" keypath="auth.verify.sentTo" tag="p" class="text-gray-900 text-base mb-6">
            <template #email><span class="font-semibold text-gray-1000 [overflow-wrap:anywhere]">{{ resendEmail }}</span></template>
          </i18n-t>
          <router-link :to="{ name: 'signin' }" class="btn-ghost">
            {{ t('auth.common.backToSignin') }}
          </router-link>
        </div>
      </div>

    </div>
  </div>
</template>
