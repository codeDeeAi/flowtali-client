<script setup lang="ts">
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { Menu, MenuButton, MenuItems, MenuItem } from '@headlessui/vue'
import { Icon } from '@iconify/vue'
import { useLocaleStore } from '@/stores/locale'
import { LOCALIZED_ROUTE_NAMES } from '@/router'
import { SUPPORTED_LOCALES, LOCALE_LABELS, DEFAULT_LOCALE, type Locale } from '@/i18n'

defineProps<{ onDesk?: boolean }>()

const route = useRoute()
const router = useRouter()
const { t } = useI18n()
const localeStore = useLocaleStore()

const current = computed<Locale>(() => localeStore.current)

function switchTo(loc: Locale) {
  if (loc === current.value) return
  localeStore.setLocale(loc)

  // On locale-prefixed routes, rewrite the URL with/without the prefix so the
  // language is reflected in the path. On other routes (auth, app) the locale
  // is persisted-state only — just swap language in place, no navigation.
  if (!LOCALIZED_ROUTE_NAMES.has(route.name as string)) return

  const params = { ...route.params }
  if (loc === DEFAULT_LOCALE) delete params.locale
  else params.locale = loc

  router
    .replace({ name: route.name as string, params, query: route.query, hash: route.hash })
    .catch(() => router.replace({ name: 'home', params: loc === DEFAULT_LOCALE ? {} : { locale: loc } }))
}
</script>

<template>
  <Menu as="div" class="relative inline-block text-left">
    <MenuButton
      :class="['flex items-center gap-1.5 min-h-11 px-3 rounded-full text-base transition-colors', onDesk ? 'hover:bg-white/10' : 'text-gray-1000 hover:bg-gray-200']"
      :aria-label="t('app.header.language') + ': ' + LOCALE_LABELS[current]"
    >
      <Icon icon="heroicons:language" class="w-4 h-4" />
      <span class="uppercase font-medium">{{ current }}</span>
      <Icon icon="heroicons:chevron-down" class="w-3 h-3" />
    </MenuButton>

    <transition
      enter-active-class="transition duration-100 ease-out"
      enter-from-class="transform scale-95 opacity-0"
      enter-to-class="transform scale-100 opacity-100"
      leave-active-class="transition duration-75 ease-in"
      leave-from-class="transform scale-100 opacity-100"
      leave-to-class="transform scale-95 opacity-0"
    >
      <MenuItems
        class="absolute right-0 z-50 mt-2 w-40 origin-top-right rounded-lg border border-gray-400 bg-gray-100 shadow-popover focus-visible:outline-2 overflow-hidden"
      >
        <MenuItem v-for="loc in SUPPORTED_LOCALES" :key="loc" v-slot="{ active }">
          <button
            type="button"
            class="flex w-full items-center justify-between px-4 min-h-11 text-base transition-colors"
            :class="[
              active ? 'bg-gray-200 text-gray-1000' : 'text-gray-900',
              loc === current ? 'font-semibold text-green-700' : '',
            ]"
            @click="switchTo(loc)"
          >
            {{ LOCALE_LABELS[loc] }}
            <Icon v-if="loc === current" icon="heroicons:check" class="w-4 h-4" />
          </button>
        </MenuItem>
      </MenuItems>
    </transition>
  </Menu>
</template>
