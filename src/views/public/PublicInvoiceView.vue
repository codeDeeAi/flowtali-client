<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { InvoiceSharedLinksService, type IInvoice } from '@/services/invoice.service'
import InvoiceDocument from '@/components/invoice/InvoiceDocument.vue'
import PublicDocShell from './PublicDocShell.vue'

const { t } = useI18n()
const token = useRoute().params.token as string

const loading = ref(true)
const locked = ref(false)
const checking = ref(false)
const codeError = ref('')
const doc = ref<IInvoice | null>(null)
const state = computed(() => loading.value ? 'loading' : doc.value ? 'ready' : locked.value ? 'locked' : 'invalid')

async function open(code?: string) {
  const res = await InvoiceSharedLinksService.getByToken(token, code)
  doc.value = res.data.data.invoice
  Promise.resolve(InvoiceSharedLinksService.recordView(token, code)).catch(() => {})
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
    <template v-if="doc?.pay_url" #action><a :href="doc.pay_url" class="pay">{{ t('document.payNow') }}</a></template>
    <div v-if="doc" class="w-full max-w-[794px]">
      <InvoiceDocument :doc="doc" fit />
    </div>
  </PublicDocShell>
</template>

<style scoped>
.pay { display: inline-flex; align-items: center; min-height: 44px; padding: 0 18px; border-radius: var(--radius-full); background: #fff; color: #08251b; font-size: 16px; font-weight: 700; transition: background-color 0.15s; }
.pay:hover { background: #c9f0d6; }
</style>
