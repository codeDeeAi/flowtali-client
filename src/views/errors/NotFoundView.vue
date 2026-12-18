<script setup lang="ts">
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'

const { t } = useI18n()
const router = useRouter()
</script>

<template>
  <main class="desk min-h-dvh grid place-items-center p-6">
    <div class="grid justify-items-center gap-9 text-center">
      <div class="slip torn-bottom" aria-hidden="true">
        <p class="text-2xl font-extrabold tracking-tight">{{ t('common.notFound.slip') }}</p>
        <p class="my-5 text-7xl font-extrabold tracking-tighter leading-none">404</p>
        <p class="flex justify-between"><span>{{ t('common.notFound.total') }}</span><b class="tabular-nums">0.00</b></p>
      </div>
      <div>
        <h1 class="section-title">{{ t('common.notFound.title') }}</h1>
        <p class="mt-3 text-xl max-w-[40ch] text-[var(--color-on-desk-muted)]">{{ t('common.notFound.text') }}</p>
      </div>
      <div class="flex flex-wrap justify-center gap-3">
        <router-link :to="{ name: 'dashboard' }" class="on-desk">{{ t('common.notFound.home') }}</router-link>
        <button type="button" class="on-desk quiet" @click="router.back()">{{ t('common.notFound.back') }}</button>
      </div>
    </div>
  </main>
</template>

<style scoped>
.slip { width: 230px; padding: 28px 26px 34px; background: #fff; color: #08251b; rotate: -3deg; }
</style>
