<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useLoaders } from '@/composables/loaders'
import { useFormErrors } from '@/composables/formErrors'
import { useNotification } from '@/composables/notification'
import { AuthService } from '@/services/auth.service'
import { useAuthStore } from '@/stores/auth'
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

const otp    = ref('')
const userId = ref('')
const email  = ref('')

const COOLDOWN = 60
const resendCooldown = ref(0)
let cooldownTimer: ReturnType<typeof setInterval> | null = null

initLoaders({ isVerifying: false, isResending: false })

onMounted(() => {
  userId.value = String(route.query.user_id ?? '')
  email.value  = String(route.query.email  ?? '')
  if (!userId.value) {
    router.replace({ name: 'signin' })
  }
})

onUnmounted(() => {
  if (cooldownTimer) clearInterval(cooldownTimer)
})

function startCooldown() {
  resendCooldown.value = COOLDOWN
  cooldownTimer = setInterval(() => {
    resendCooldown.value -= 1
    if (resendCooldown.value <= 0 && cooldownTimer) {
      clearInterval(cooldownTimer)
      cooldownTimer = null
    }
  }, 1000)
}

const canSubmit = computed(() => otp.value.length === 6)
const canResend = computed(() => resendCooldown.value === 0 && !getLoader('isResending'))

const handleResend = async () => {
  if (!canResend.value) return
  setLoader('isResending', true)
  try {
    await AuthService.resendForcedSetupCode(userId.value)
    startCooldown()
    notify(t('auth.common.resent'), 'success')
  } catch {
    notify(t('auth.common.resendFailed'), 'error')
  } finally {
    setLoader('isResending', false)
  }
}

const handleVerify = async () => {
  clearAllErrors()

  if (!canSubmit.value) {
    setError('otp', t('auth.common.codeRequired'))
    return
  }

  setLoader('isVerifying', true)

  try {
    const res = await AuthService.completeForcedMfaSetup(userId.value, otp.value)
    const data = res.data.data as ILoginData
    authStore.setAuthData(data)
    notify(t('auth.mfaSetup.done'), 'success')
    const dest = route.query.redirect ? String(route.query.redirect) : { name: 'dashboard' }
    router.push(dest)
  } catch (err: any) {
    const message = err?.response?.data?.message ?? t('auth.common.verifyFailed')
    setError('otp', message)
    otp.value = ''
  } finally {
    setLoader('isVerifying', false)
  }
}
</script>

<template>
  <div class="desk min-h-[calc(100dvh-80px)] flex flex-col items-center justify-center px-4 pt-6 pb-16">
    <div class="auth-card text-gray-1000 w-full max-w-[480px] p-6 sm:p-9 relative">
      <router-link :to="{ name: 'signin' }" class="flex items-center gap-2 text-gray-700 text-base mb-7 hover:text-gray-1000">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M19 12H5M12 19l-7-7 7-7" />
        </svg>
        {{ t('auth.common.backToSignin') }}
      </router-link>

      <div class="w-12 h-12 rounded-full bg-green-100 border border-green-400 flex items-center justify-center mb-5">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
        </svg>
      </div>

      <h1 class="text-4xl font-extrabold tracking-tight leading-tight text-gray-1000 mb-1">{{ t('auth.mfaSetup.title') }}</h1>
      <p class="text-gray-700 text-base mb-2">
        {{ t('auth.mfaSetup.required') }}
      </p>
      <i18n-t scope="global" keypath="auth.mfaSetup.sentTo" tag="p" class="text-gray-700 text-base mb-7">
        <template #email><span class="font-semibold text-gray-1000 [overflow-wrap:anywhere]">{{ email || t('auth.common.yourEmail') }}</span></template>
      </i18n-t>

      <BasicAlert type="danger" class="mb-4" v-if="getError('otp').value">
        <span>{{ getError('otp').value }}</span>
      </BasicAlert>

      <form class="flex flex-col gap-4" novalidate @submit.prevent="handleVerify">
        <InputField
          v-model="otp"
          :label-text="t('auth.mfaSetup.code')"
          type="text"
          :error="''"
          input-classes="tracking-widest font-mono text-center"
          autocomplete="one-time-code"
          placeholder="A1B2C3"
          maxlength="6"
        />

        <button
          type="submit"
          class="btn-primary w-full"
          :disabled="!canSubmit || getLoader('isVerifying')"
        >
          <span v-if="!getLoader('isVerifying')">{{ t('auth.mfaSetup.submit') }}</span>
          <span v-else class="flex items-center justify-center gap-2">
            <svg class="animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4" />
            </svg>
            {{ t('auth.common.verifying') }}
          </span>
        </button>
      </form>

      <!-- Resend section -->
      <div class="mt-6 p-4 rounded-2xl bg-gray-200/60 border border-gray-400">
        <p class="text-gray-700 text-sm mb-3">{{ t('auth.common.noCode') }}</p>
        <button
          type="button"
          class="w-full min-h-11 flex items-center justify-center gap-2 text-base font-semibold px-4 rounded-full border transition-colors"
          :class="canResend
            ? 'border-green-700/30 text-green-700 hover:bg-green-700/10'
            : 'border-gray-500 text-gray-700 cursor-not-allowed'"
          :disabled="!canResend"
          @click="handleResend"
        >
          <svg v-if="getLoader('isResending')" class="animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4" />
          </svg>
          <svg v-else-if="resendCooldown > 0" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>
          </svg>
          <svg v-else width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <polyline points="1 4 1 10 7 10"/><path d="M3.51 15a9 9 0 1 0 .49-3.21"/>
          </svg>
          <span v-if="getLoader('isResending')">{{ t('auth.common.sending') }}</span>
          <span v-else-if="resendCooldown > 0">{{ t('auth.common.resendIn', { seconds: resendCooldown }) }}</span>
          <span v-else>{{ t('auth.common.resend') }}</span>
        </button>
      </div>
    </div>
  </div>
</template>
