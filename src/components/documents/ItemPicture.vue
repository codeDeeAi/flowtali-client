<script setup lang="ts">
/** The picture of one line item, for designs that show products. */
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { Icon } from '@iconify/vue'
import { useNotification } from '@/composables/notification'
import { MediaService } from '@/services/media.service'
import { shrinkImage } from './shrinkImage'

defineProps<{ name: string }>()
const url = defineModel<string | null>()
const { t } = useI18n()
const { notify } = useNotification()
const input = ref<HTMLInputElement | null>(null)
const busy = ref(false)

async function choose(e: Event) {
  const field = e.target as HTMLInputElement
  const file = field.files?.[0]
  field.value = ''
  if (!file) return
  busy.value = true
  try {
    const fd = new FormData()
    fd.append('files[0][type]', 'item_picture')
    fd.append('files[0][file]', await shrinkImage(file))
    const saved = (await MediaService.upload(fd)).data.data[0]
    if (saved) url.value = saved.url
  } catch {
    notify(t('designs.picture.failed'), 'error')
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <div class="flex items-center gap-2">
    <button type="button" class="flex flex-1 min-w-0 items-center gap-3 min-h-11 p-1.5 pr-3 rounded-lg bg-gray-100 text-base text-left hover:bg-gray-300 disabled:opacity-60" :disabled="busy" @click="input?.click()">
      <img v-if="url" :src="url" alt="" class="w-11 h-11 rounded-md object-cover shrink-0">
      <span v-else class="grid place-items-center w-11 h-11 rounded-md bg-gray-400 shrink-0"><Icon :icon="busy ? 'lucide:loader-2' : 'lucide:image-plus'" class="w-5 h-5" :class="{ 'animate-spin': busy }" aria-hidden="true" /></span>
      <span class="truncate">{{ busy ? t('designs.picture.uploading') : url ? t('designs.picture.change') : t('designs.picture.add') }}<span class="sr-only"> {{ name }}</span></span>
    </button>
    <button v-if="url && !busy" type="button" class="grid place-items-center w-11 h-11 rounded-full shrink-0 hover:bg-gray-300" :aria-label="t('designs.picture.remove')" @click="url = null"><Icon icon="lucide:trash-2" class="w-5 h-5" aria-hidden="true" /></button>
    <input ref="input" type="file" accept="image/*" class="hidden" @change="choose">
  </div>
</template>
