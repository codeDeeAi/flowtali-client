<script setup lang="ts">
import { Icon } from '@iconify/vue'
import { RouterLink } from 'vue-router'
import { useI18n } from 'vue-i18n'
import NotificationsDropdown from '@/components/notifications/NotificationsDropdown.vue'
import ProfileDropdown from '@/components/profile/ProfileDropdown.vue'
import LanguageSwitcher from '@/components/LanguageSwitcher.vue'
import FlowtaliLogo from '@/components/ui/FlowtaliLogo.vue'

defineEmits<{
  toggleSidebar: []
}>()

const { t }     = useI18n()


</script>

<template>
  <nav class="flex items-center justify-between px-4 h-16 bg-bg-200 md:bg-gray-100 shrink-0 z-20">

    <!-- Left: hamburger + logo + breadcrumb -->
    <div class="flex items-center gap-3">
      <!-- Hamburger (mobile only) -->
      <button
        class="md:hidden flex items-center justify-center w-11 h-11 rounded-full text-gray-900 hover:text-gray-1000 hover:bg-gray-400 transition-colors"
        @click="$emit('toggleSidebar')"
        :aria-label="t('app.header.toggleSidebar')"
      >
        <Icon icon="lucide:menu" class="w-5 h-5" />
      </button>

      <!-- Flowtali wordmark -->
      <RouterLink :to="{ name: 'dashboard' }" class="md:hidden flex items-center shrink-0 min-h-11">
        <FlowtaliLogo variant="full" :size="24" />
      </RouterLink>

    </div>

    <!-- Right: Actions -->
    <div class="flex items-center gap-1.5">
      <!-- Language switcher -->
      <LanguageSwitcher />

      <!-- Notifications dropdown -->
      <NotificationsDropdown />

      <!-- Profile dropdown -->
      <ProfileDropdown />
    </div>

  </nav>
</template>
