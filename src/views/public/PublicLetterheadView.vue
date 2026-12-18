<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { SharedLinksService } from '@/services/shared-links.service'
import type { ILetterhead } from '@/services/letterhead.service'
import LetterSheet from '@/components/documents/paper/LetterSheet.vue'
import PublicDocShell from './PublicDocShell.vue'

const { t } = useI18n()
const token = useRoute().params.token as string

const loading = ref(true)
const locked = ref(false)
const checking = ref(false)
const codeError = ref('')
const doc = ref<ILetterhead | null>(null)
const state = computed(() => loading.value ? 'loading' : doc.value ? 'ready' : locked.value ? 'locked' : 'invalid')

async function open(code?: string) {
  const res = await SharedLinksService.getByToken(token, code)
  doc.value = res.data.data.letterhead
  Promise.resolve(SharedLinksService.recordView(token)).catch(() => {})
}

onMounted(async () => {
  try {
    await open()
  } catch (err: any) {
    locked.value = err?.response?.status === 403
  } finally {
    loading.value = false
  }
})

async function unlock(code: string) {
  codeError.value = ''
  checking.value = true
  try {
    await open(code)
  } catch (err: any) {
    if (err?.response?.status === 403) codeError.value = t('share.wrongCode')
    else locked.value = false
  } finally {
    checking.value = false
  }
}
</script>

<template>
  <PublicDocShell :state="state" :checking="checking" :code-error="codeError" @unlock="unlock">
    <div v-if="doc" class="w-full max-w-[794px]">
      <LetterSheet :doc="doc" fit />
    </div>
  </PublicDocShell>
</template>
