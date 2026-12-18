<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { useNotification } from '@/composables/notification'
import { AuthService } from '@/services/auth.service'
import type { ILoginData } from '@/types/auth.types'

const { t } = useI18n()
const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()
const { notify } = useNotification()

const error = ref('')

onMounted(async () => {
  const code = String(route.query.code ?? '')
  const errorParam = route.query.error

  if (errorParam) {
    error.value = t('auth.google.cancelled')
    return
  }

  if (!code) {
    error.value = t('auth.google.invalid')
    return
  }

  try {
    const res = await AuthService.googleCallback(code)
    const data = res.data.data as ILoginData
    authStore.setAuthData(data)
    notify(t('auth.signin.welcomeToast'), 'success')
    const dest = route.query.state ? String(route.query.state) : { name: 'dashboard' }
    router.replace(dest)
  } catch (err: any) {
    error.value = err?.response?.data?.message ?? t('auth.google.failed')
  }
})
</script>

<template>
  <div class="desk min-h-[calc(100dvh-80px)] flex flex-col items-center justify-center px-4">
    <div class="auth-card text-gray-1000 w-full max-w-[480px] p-6 sm:p-9 text-center">

      <div v-if="!error" class="py-8">
        <svg class="animate-spin w-10 h-10 text-green-700 mx-auto mb-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4" />
        </svg>
        <p class="text-gray-700">{{ t('auth.google.completing') }}</p>
      </div>

      <div v-else class="py-4">
        <div class="w-16 h-16 rounded-full bg-red-50 border border-red-200 flex items-center justify-center mx-auto mb-5">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="var(--color-red-700)" stroke-width="2.5">
            <circle cx="12" cy="12" r="10" /><line x1="12" y1="8" x2="12" y2="12" /><line x1="12" y1="16" x2="12.01" y2="16" />
          </svg>
        </div>
        <h2 class="text-3xl font-extrabold tracking-tight text-gray-1000 mb-2">{{ t('auth.google.failedTitle') }}</h2>
        <p class="text-gray-900 text-sm mb-6">{{ error }}</p>
        <router-link :to="{ name: 'signin' }" class="btn-primary">
          {{ t('auth.google.tryAgain') }}
        </router-link>
      </div>

    </div>
  </div>
</template>
