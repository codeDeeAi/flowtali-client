<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { ref, computed, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { useLoaders } from '@/composables/loaders'
import { useFormErrors } from '@/composables/formErrors'
import { useYupForm } from '@/composables/useYupForm'
import { AuthService } from '@/services/auth.service'
import InputField from '@/components/form/InputField.vue'
import PasswordField from '@/components/form/PasswordField.vue'
import BasicAlert from '@/components/alerts/BasicAlert.vue'
import { resetPasswordSchema } from './validation/schema'

const { t } = useI18n()
const route = useRoute()
const { initLoaders, setLoader, getLoader } = useLoaders()
const { getError, setError, setErrors, clearAllErrors } = useFormErrors()
const { validate } = useYupForm()

const form = ref({
  email: '',
  token: '',
  password: '',
  password_confirmation: '',
})

const success = ref(false)

initLoaders({ isResetting: false })

const canSubmit = computed(
  () => !!form.value.email && !!form.value.token && !!form.value.password && !!form.value.password_confirmation,
)

const handleReset = async () => {
  clearAllErrors()

  const valid = await validate(resetPasswordSchema, form.value)
  if (!valid.valid) {
    setErrors(valid.errors ?? {})
    return
  }

  setLoader('isResetting', true)

  try {
    await AuthService.resetPassword(
      form.value.email,
      form.value.token,
      form.value.password,
      form.value.password_confirmation,
    )
    success.value = true
  } catch (err: any) {
    const message = err?.response?.data?.message ?? t('auth.reset.failed')
    const errors = err?.response?.data?.errors
    if (errors) {
      setErrors(errors)
    } else {
      setError('general', message)
    }
  } finally {
    setLoader('isResetting', false)
  }
}

onMounted(() => {
  if (route.query.email) form.value.email = String(route.query.email)
  if (route.query.token) form.value.token = String(route.query.token)
})
</script>

<template>
  <div class="desk min-h-[calc(100dvh-80px)] flex flex-col items-center justify-center px-4 pt-6 pb-16">
    <div class="auth-card text-gray-1000 w-full max-w-[480px] p-6 sm:p-9 relative">

      <div v-if="!success">
        <router-link :to="{ name: 'forgot-password' }" class="flex items-center gap-2 text-gray-700 text-base mb-7 hover:text-gray-1000">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M19 12H5M12 19l-7-7 7-7" />
          </svg>
          {{ t('auth.common.back') }}
        </router-link>

        <h1 class="text-4xl font-extrabold tracking-tight leading-tight text-gray-1000 mb-1">{{ t('auth.reset.title') }}</h1>
        <p class="text-gray-700 text-base mb-7">{{ t('auth.reset.subtitle') }}</p>

        <BasicAlert type="danger" class="mb-4" v-if="getError('general').value">
          <span>{{ getError('general').value }}</span>
        </BasicAlert>

        <form class="flex flex-col gap-4" novalidate @submit.prevent="handleReset">
          <InputField
            v-model="form.email"
            :label-text="t('auth.emailAddress')"
            type="email"
            :error="getError('email').value || ''"
            input-classes=""
            autocomplete="email"
            placeholder=""
          />

          <InputField
            v-model="form.token"
            :label-text="t('auth.reset.code')"
            type="text"
            :error="getError('token').value || ''"
            input-classes="tracking-widest font-mono text-center"
            autocomplete="off"
            placeholder="A1B2C3"
            maxlength="6"
          />

          <PasswordField
            v-model="form.password"
            :label-text="t('auth.reset.newPassword')"
            :error="getError('password').value || ''"
            input-classes=""
            :placeholder="t('auth.signup.passwordPlaceholder')"
            autocomplete="new-password"
            :use-strength-indicator="true"
          />

          <PasswordField
            v-model="form.password_confirmation"
            :label-text="t('auth.reset.confirmPassword')"
            :error="getError('password_confirmation').value || ''"
            input-classes=""
            :placeholder="t('auth.reset.repeat')"
            autocomplete="new-password"
          />

          <button
            type="submit"
            class="btn-primary w-full mt-1"
            :disabled="!canSubmit || getLoader('isResetting')"
          >
            <span v-if="!getLoader('isResetting')">{{ t('auth.reset.submit') }}</span>
            <span v-else class="flex items-center justify-center gap-2">
              <svg class="animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4" />
              </svg>
              {{ t('auth.reset.submitting') }}
            </span>
          </button>
        </form>
      </div>

      <div v-else class="text-center py-4">
        <div class="w-16 h-16 rounded-full bg-green-100 border border-green-400 flex items-center justify-center mx-auto mb-5">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
            <polyline points="20 6 9 17 4 12" />
          </svg>
        </div>
        <h2 class="text-3xl font-extrabold tracking-tight text-gray-1000 mb-2">{{ t('auth.reset.doneTitle') }}</h2>
        <p class="text-gray-900 text-sm mb-6">{{ t('auth.reset.doneText') }}</p>
        <router-link :to="{ name: 'signin' }" class="btn-primary">
          {{ t('auth.common.signIn') }}
        </router-link>
      </div>
    </div>
  </div>
</template>
