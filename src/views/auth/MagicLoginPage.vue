<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { ref, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useLoaders } from '@/composables/loaders'
import { useFormErrors } from '@/composables/formErrors'
import { useNotification } from '@/composables/notification'
import { useAuthStore } from '@/stores/auth'
import { AuthService } from '@/services/auth.service'
import InputField from '@/components/form/InputField.vue'
import BasicAlert from '@/components/alerts/BasicAlert.vue'
import type { ILoginData } from '@/types/auth.types'

const { t } = useI18n()
const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()
const { notify } = useNotification()
const { initLoaders, setLoader, getLoader } = useLoaders()
const { getError, setError, clearAllErrors } = useFormErrors()

const email = ref('')
const sent = ref(false)

// Verify mode: URL has user_id + token
const verifyMode = ref(false)
const isAutoVerifying = ref(false)
const verifyError = ref('')

initLoaders({ isSending: false, isVerifying: false })

const redirectAfterLogin = (loginData: ILoginData) => {
  authStore.setAuthData(loginData)
  notify(t('auth.signin.welcomeToast'), 'success')
  const dest = route.query.redirect ? String(route.query.redirect) : { name: 'dashboard' }
  router.push(dest)
}

const handleRequest = async () => {
  clearAllErrors()
  if (!email.value) {
    setError('email', t('auth.validation.emailRequired'))
    return
  }

  setLoader('isSending', true)
  try {
    await AuthService.requestMagicLogin(email.value)
    sent.value = true
  } catch (err: any) {
    const message = err?.response?.data?.message ?? t('auth.common.genericError')
    setError('general', message)
  } finally {
    setLoader('isSending', false)
  }
}

const handleVerify = async (userId: string, token: string) => {
  setLoader('isVerifying', true)
  try {
    const res = await AuthService.verifyMagicLogin(userId, token)
    redirectAfterLogin(res.data.data as ILoginData)
  } catch (err: any) {
    verifyError.value = err?.response?.data?.message ?? t('auth.magic.expiredText')
  } finally {
    setLoader('isVerifying', false)
    isAutoVerifying.value = false
  }
}

// The page is reused when only the query changes, so leave the expired state by hand.
const requestNewLink = () => {
  verifyMode.value = false
  verifyError.value = ''
  router.replace({ name: 'auth.magic-login' })
}

onMounted(() => {
  const qUserId = String(route.query.user_id ?? '')
  const qToken = String(route.query.token ?? '')

  if (qUserId && qToken) {
    verifyMode.value = true
    isAutoVerifying.value = true
    handleVerify(qUserId, qToken)
  }
})
</script>

<template>
  <div class="desk min-h-[calc(100dvh-80px)] flex flex-col items-center justify-center px-4 pt-6 pb-16">
    <div class="auth-card text-gray-1000 w-full max-w-[480px] p-6 sm:p-9 relative">

      <!-- Auto-verify in progress -->
      <div v-if="verifyMode && isAutoVerifying" class="text-center py-8">
        <svg class="animate-spin w-10 h-10 text-green-700 mx-auto mb-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4" />
        </svg>
        <p class="text-gray-700">{{ t('auth.magic.signingIn') }}</p>
      </div>

      <!-- Verify error -->
      <div v-else-if="verifyMode && verifyError" class="text-center py-4">
        <div class="w-16 h-16 rounded-full bg-red-50 border border-red-200 flex items-center justify-center mx-auto mb-5">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="var(--color-red-700)" stroke-width="2.5">
            <circle cx="12" cy="12" r="10" /><line x1="12" y1="8" x2="12" y2="12" /><line x1="12" y1="16" x2="12.01" y2="16" />
          </svg>
        </div>
        <h2 class="text-3xl font-extrabold tracking-tight text-gray-1000 mb-2">{{ t('auth.magic.expiredTitle') }}</h2>
        <p class="text-gray-900 text-sm mb-6">{{ verifyError }}</p>
        <button type="button" class="btn-primary" @click="requestNewLink">
          {{ t('auth.magic.newLink') }}
        </button>
      </div>

      <!-- Request form -->
      <div v-else-if="!sent">
        <router-link :to="{ name: 'signin' }" class="flex items-center gap-2 text-gray-700 text-base mb-7 hover:text-gray-1000">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M19 12H5M12 19l-7-7 7-7" />
          </svg>
          {{ t('auth.common.backToSignin') }}
        </router-link>

        <h1 class="text-4xl font-extrabold tracking-tight leading-tight text-gray-1000 mb-1">{{ t('auth.magic.title') }}</h1>
        <p class="text-gray-700 text-base mb-7">{{ t('auth.magic.subtitle') }}</p>

        <BasicAlert type="danger" class="mb-4" v-if="getError('general').value">
          <span>{{ getError('general').value }}</span>
        </BasicAlert>

        <form class="flex flex-col gap-4" novalidate @submit.prevent="handleRequest">
          <InputField
            v-model="email"
            :label-text="t('auth.emailAddress')"
            type="email"
            :error="getError('email').value || ''"
            input-classes=""
            autocomplete="email"
            placeholder="you@example.com"
          />

          <button
            type="submit"
            class="btn-primary w-full"
            :disabled="getLoader('isSending')"
          >
            <span v-if="!getLoader('isSending')">{{ t('auth.magic.submit') }}</span>
            <span v-else class="flex items-center justify-center gap-2">
              <svg class="animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4" />
              </svg>
              {{ t('auth.common.sending') }}
            </span>
          </button>
        </form>
      </div>

      <!-- Sent success -->
      <div v-else class="text-center py-4">
        <div class="w-16 h-16 rounded-full bg-green-100 border border-green-400 flex items-center justify-center mx-auto mb-5">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
            <polyline points="22,6 12,13 2,6" />
          </svg>
        </div>
        <h2 class="text-3xl font-extrabold tracking-tight text-gray-1000 mb-2">{{ t('auth.common.checkEmail') }}</h2>
        <i18n-t scope="global" keypath="auth.magic.sentTo" tag="p" class="text-gray-900 text-base mb-6">
          <template #email><span class="font-semibold text-gray-1000 [overflow-wrap:anywhere]">{{ email }}</span></template>
        </i18n-t>
        <router-link :to="{ name: 'signin' }" class="btn-ghost">
          {{ t('auth.common.backToSignin') }}
        </router-link>
      </div>

    </div>
  </div>
</template>
