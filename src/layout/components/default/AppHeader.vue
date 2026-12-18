<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { Icon } from '@iconify/vue'
import { useAuthStore } from '@/stores/auth'
import FlowtaliLogo from '@/components/ui/FlowtaliLogo.vue'
import LanguageSwitcher from '@/components/LanguageSwitcher.vue'

const { t } = useI18n()
const authStore = useAuthStore()
const route = useRoute()
const router = useRouter()
const open = ref(false)

const pages = computed(() => [
  { id: 'documents', name: t('nav.documents') },
  { id: 'designs', name: t('nav.designs') },
  { id: 'pricing', name: t('nav.pricing') },
  { id: 'faq', name: t('nav.faq') },
])

watch(() => route.fullPath, () => { open.value = false })

async function goTo(id: string) {
  open.value = false
  if (route.name !== 'home') await router.push({ name: 'home' })
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' })
}
</script>

<template>
  <header class="desk relative z-40">
    <nav :aria-label="t('nav.main')" class="wrap flex items-center gap-2 lg:gap-6 h-20">
      <router-link :to="{ name: 'home' }" class="min-h-11 flex items-center mr-auto"><FlowtaliLogo variant="full" :size="28" theme="on-desk" /></router-link>
      <div class="hidden lg:flex items-center gap-6">
        <a v-for="p in pages" :key="p.id" :href="`/#${p.id}`" class="link" @click.prevent="goTo(p.id)">{{ p.name }}</a>
        <router-link :to="{ name: 'docs.embed' }" class="link">{{ t('nav.developers') }}</router-link>
      </div>
      <LanguageSwitcher on-desk />
      <div class="hidden sm:flex gap-2">
        <router-link v-if="authStore.isLoggedIn" :to="{ name: 'dashboard' }" class="on-desk">{{ t('nav.dashboard') }}</router-link>
        <template v-else>
          <router-link :to="{ name: 'signin' }" class="on-desk quiet">{{ t('nav.login') }}</router-link>
          <router-link :to="{ name: 'signup' }" class="on-desk max-md:hidden!">{{ t('nav.getStartedFree') }}</router-link>
        </template>
      </div>
      <button type="button" class="lg:hidden w-11 h-11 grid place-items-center rounded-full hover:bg-white/10" :aria-label="open ? t('nav.close') : t('nav.menu')" :aria-expanded="open" aria-controls="site-menu" @click="open = !open">
        <Icon :icon="open ? 'lucide:x' : 'lucide:menu'" class="w-6 h-6" />
      </button>
    </nav>
    <div v-if="open" id="site-menu" class="desk lg:hidden absolute inset-x-0 top-full rounded-b-3xl px-6 pt-2 pb-8 shadow-popover" @keydown.esc="open = false">
      <a v-for="p in pages" :key="p.id" :href="`/#${p.id}`" class="flex items-center min-h-13 text-2xl font-bold" @click.prevent="goTo(p.id)">{{ p.name }}</a>
      <router-link :to="{ name: 'docs.embed' }" class="flex items-center min-h-13 text-2xl font-bold">{{ t('nav.developers') }}</router-link>
      <div class="mt-5 grid gap-3">
        <router-link v-if="authStore.isLoggedIn" :to="{ name: 'dashboard' }" class="on-desk">{{ t('nav.dashboard') }}</router-link>
        <template v-else>
          <router-link :to="{ name: 'signup' }" class="on-desk">{{ t('nav.getStartedFree') }}</router-link>
          <router-link :to="{ name: 'signin' }" class="on-desk quiet">{{ t('nav.login') }}</router-link>
        </template>
      </div>
    </div>
  </header>
</template>

<style scoped>
.link { display: inline-flex; align-items: center; min-height: 44px; font-weight: 600; text-underline-offset: 6px; text-decoration-thickness: 2px; }
.link:hover { text-decoration-line: underline; }
</style>
