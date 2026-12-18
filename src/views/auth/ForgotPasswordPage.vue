<script lang="ts" setup>
import { useI18n } from 'vue-i18n'
import { ref } from 'vue'
import InputField from '@/components/form/InputField.vue'
import BasicAlert from '@/components/alerts/BasicAlert.vue'
import { useLoaders } from '@/composables/loaders'
import { useFormErrors } from '@/composables/formErrors'
import { AuthService } from '@/services/auth.service'

const { t } = useI18n()
const email = ref('')
const sent = ref(false)

const { initLoaders, setLoader, getLoader } = useLoaders()
const { getError, setError, clearAllErrors } = useFormErrors()

initLoaders({ isSending: false })

const handleForgot = async () => {
  clearAllErrors()

  if (!email.value) {
    setError('email', t('auth.validation.emailRequired'))
    return
  }

  setLoader('isSending', true)

  try {
    await AuthService.forgotPassword(email.value)
    sent.value = true
  } catch (err: any) {
    const message = err?.response?.data?.message ?? t('auth.common.genericError')
    setError('general', message)
  } finally {
    setLoader('isSending', false)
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

      <div v-if="!sent">
        <h1 class="text-4xl font-extrabold tracking-tight leading-tight text-gray-1000 mb-2">{{ t('auth.forgot.title') }}</h1>
        <p class="text-gray-700 text-base mb-7">{{ t('auth.forgot.subtitle') }}</p>

        <BasicAlert type="danger" class="mb-4" v-if="getError('general').value">
          <span>{{ getError('general').value }}</span>
        </BasicAlert>

        <form class="flex flex-col gap-4" novalidate @submit.prevent="handleForgot">
          <InputField
            v-model="email"
            :label-text="t('auth.emailAddress')"
            type="email"
            :error="getError('email').value || ''"
            input-classes=""
            autocomplete="email"
            placeholder="ada@studio.io"
          />
          <button
            type="submit"
            class="btn-primary w-full"
            :disabled="getLoader('isSending')"
          >
            <span v-if="!getLoader('isSending')">{{ t('auth.forgot.submit') }}</span>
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
        <i18n-t scope="global" keypath="auth.forgot.sentTo" tag="p" class="text-gray-900 text-base mb-6">
          <template #email><span class="font-semibold text-gray-1000 [overflow-wrap:anywhere]">{{ email }}</span></template>
        </i18n-t>
        <router-link :to="{ name: 'auth.reset-password', query: { email } }" class="btn-primary mb-3">
          {{ t('auth.forgot.enterCode') }}
        </router-link>
        <br />
        <router-link :to="{ name: 'signin' }" class="btn-ghost">
          {{ t('auth.common.backToSignin') }}
        </router-link>
      </div>
    </div>
  </div>
</template>
