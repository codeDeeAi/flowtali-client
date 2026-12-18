<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { ReceiptSharedLinksService, type IReceipt } from '@/services/receipt.service'
import ReceiptDocument from '@/components/receipt/ReceiptDocument.vue'
import { receiptToForm } from '@/components/receipt/receiptDocument'
import PublicDocShell from './PublicDocShell.vue'

const { t } = useI18n()
const token = useRoute().params.token as string

const loading = ref(true)
const locked = ref(false)
const checking = ref(false)
const codeError = ref('')
const doc = ref<IReceipt | null>(null)
const state = computed(() => loading.value ? 'loading' : doc.value ? 'ready' : locked.value ? 'locked' : 'invalid')

async function open(code?: string) {
  const res = await ReceiptSharedLinksService.getByToken(token, code)
  doc.value = res.data.data.receipt
  Promise.resolve(ReceiptSharedLinksService.recordView(token)).catch(() => {})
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
      <ReceiptDocument :form="receiptToForm(doc)" :stamp-color="doc.stamp_color" fit />
    </div>
  </PublicDocShell>
</template>
