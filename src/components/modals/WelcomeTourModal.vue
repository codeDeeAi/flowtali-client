<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import FlowtaliLogo from '@/components/ui/FlowtaliLogo.vue'

const emit = defineEmits<{
  startTour: []
  skip: []
}>()
const { t } = useI18n()
</script>

<template>
  <Teleport to="body">
    <div class="fixed inset-0 bg-black/60 z-[200] flex items-center justify-center p-4">
      <div role="dialog" aria-modal="true" aria-labelledby="welcome-title" class="bg-gray-100 rounded-xl overflow-hidden w-full max-w-md shadow-popover">
        <div class="desk h-36 grid place-items-center"><FlowtaliLogo variant="icon" :size="72" theme="on-desk" /></div>
        <div class="p-8">
          <h2 id="welcome-title" class="text-3xl font-extrabold tracking-tight">{{ t('app.welcome.title') }}</h2>
          <p class="mt-2 text-lg leading-normal text-gray-700">{{ t('app.welcome.text') }}</p>
          <div class="mt-7 flex flex-wrap gap-3">
            <button type="button" class="btn-primary" @click="emit('startTour')">{{ t('app.welcome.start') }}</button>
            <button type="button" class="btn-ghost" @click="emit('skip')">{{ t('app.welcome.skip') }}</button>
          </div>
        </div>
      </div>
    </div>
  </Teleport>
</template>
