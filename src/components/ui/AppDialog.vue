<script setup lang="ts">
/** A dialog: keeps focus inside, closes on Escape or a click outside, and submits with Enter. */
import { Dialog, DialogPanel, DialogTitle } from '@headlessui/vue'
import { useI18n } from 'vue-i18n'
import { Icon } from '@iconify/vue'

defineProps<{ title: string; text?: string }>()
defineEmits<{ submit: [] }>()
const open = defineModel<boolean>({ required: true })
const { t } = useI18n()
</script>

<template>
  <Dialog :open="open" class="relative z-200" @close="open = false">
    <div class="fixed inset-0 bg-black/60" aria-hidden="true" />
    <div class="fixed inset-0 overflow-y-auto">
      <div class="min-h-full grid place-items-center p-4">
        <DialogPanel as="form" class="w-full max-w-md rounded-xl bg-gray-200 p-5 sm:p-7 text-gray-1000" novalidate @submit.prevent="$emit('submit')">
          <div class="flex items-start justify-between gap-3">
            <DialogTitle as="h2" class="pt-1.5 text-[22px] leading-tight font-extrabold tracking-tight text-balance">{{ title }}</DialogTitle>
            <button type="button" class="-mr-2 grid place-items-center w-11 h-11 shrink-0 rounded-full hover:bg-gray-300" :aria-label="t('common.dialog.close')" @click="open = false">
              <Icon icon="lucide:x" class="w-5 h-5" aria-hidden="true" />
            </button>
          </div>
          <p v-if="text" class="mt-1 text-base text-gray-700 text-pretty">{{ text }}</p>
          <div v-if="$slots.default" class="mt-5"><slot /></div>
          <div v-if="$slots.actions" class="mt-6 flex flex-wrap justify-end gap-3"><slot name="actions" /></div>
        </DialogPanel>
      </div>
    </div>
  </Dialog>
</template>
