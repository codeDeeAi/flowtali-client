<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'
import FlowtaliLogo from '@/components/ui/FlowtaliLogo.vue'

const { t } = useI18n()
const route = useRoute()
const links = computed(() => [
  { name: 'docs.embed', label: t('footer.embedSdk') },
  { name: 'changelog', label: t('footer.changelog') },
  { name: 'about', label: t('footer.about') },
  { name: 'privacy', label: t('footer.privacy') },
  { name: 'terms', label: t('footer.terms') },
  { name: 'contact', label: t('footer.contact') },
])
</script>

<template>
  <footer :class="['desk', route.name === 'home' && 'rounded-t-3xl']">
    <div class="wrap">
      <div v-if="route.name === 'home'" class="pt-20 pb-16 flex flex-wrap items-end justify-between gap-8">
        <h2 class="section-title max-w-[16ch]">{{ t('home.cta.title') }}</h2>
        <div><router-link :to="{ name: 'signup' }" class="on-desk">{{ t('home.hero.create') }}</router-link><p class="mt-3 text-[var(--color-on-desk-muted)]">{{ t('home.hero.free') }}</p></div>
      </div>
      <div class="py-8 flex flex-wrap items-center justify-between gap-x-8 gap-y-4">
        <router-link :to="{ name: 'home' }"><FlowtaliLogo variant="full" :size="26" theme="on-desk" /></router-link>
        <nav :aria-label="t('footer.company')" class="flex flex-wrap gap-x-7">
          <router-link v-for="l in links" :key="l.name" :to="{ name: l.name }" class="inline-flex items-center min-h-11 font-semibold hover:underline underline-offset-6 decoration-2">{{ l.label }}</router-link>
        </nav>
        <p class="w-full text-[15px] text-[var(--color-on-desk-muted)]">{{ t('footer.copyright', { year: new Date().getFullYear() }) }}</p>
      </div>
    </div>
  </footer>
</template>
