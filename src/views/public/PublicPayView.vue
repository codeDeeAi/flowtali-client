<script setup lang="ts">
/**
 * The page a client lands on from an invoice's "Pay online" link.
 *
 * Shows who is asking and for how much, takes an email for the receipt, and
 * hands off to the gateway's hosted checkout. On the way back (?reference=…)
 * it asks the API — never the redirect — whether the payment went through.
 */
import { ref, computed, nextTick, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { Icon } from '@iconify/vue'
import FlowtaliLogo from '@/components/ui/FlowtaliLogo.vue'
import PaperSeal from '@/components/documents/paper/PaperSeal.vue'
import { formatMoney } from '@/utils/money'
import { usePaperMotion } from '@/composables/usePaperMotion'
import { PayLinkService, apiError } from '@/services/payout.service'
import type { IPayLinkSummary } from '@/types/payout.types'

const route = useRoute()
const { t, locale } = useI18n()
const token = route.params.token as string

const loading  = ref(true)
const missing  = ref(false)
const summary  = ref<IPayLinkSummary | null>(null)
const outcome  = ref<'succeeded' | 'pending' | 'failed' | null>(null)
const checking = ref(false)

const email    = ref('')
const name     = ref('')
const starting = ref(false)
const error    = ref('')
const cancelled = ref(route.query.cancelled === '1')

const inv = computed(() => summary.value?.invoice)
const owed = computed(() => inv.value?.balance_due ?? inv.value?.total ?? 0)
const partPaid = computed(() => !isPaid.value && (inv.value?.amount_paid ?? 0) > 0)
// The invoice can have grown while its client was paying: then it isn't settled yet.
const isPaid = computed(() => inv.value?.status === 'paid' || (outcome.value === 'succeeded' && owed.value <= 0))

const money = (amount: number, currency: string) =>
  formatMoney(amount, currency, locale.value)

const { stampLands, receiptPrints } = usePaperMotion()
const bill = ref<HTMLElement | null>(null)
const seal = ref<HTMLElement | null>(null)
const slip = ref<HTMLElement | null>(null)
const checkFailed = ref(false)

const initials = computed(() => (inv.value?.from_name ?? '').split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase())
const payer = computed(() => inv.value?.to_company || inv.value?.to_name || '')
const items = computed(() => inv.value?.items?.slice(0, 4) ?? [])
const moreItems = computed(() => (inv.value?.items?.length ?? 0) - items.value.length)
const isLate = computed(() => {
  const due = inv.value?.due_date
  return !!due && new Date(`${due.slice(0, 10)}T23:59:59`) < new Date()
})

/** Only right after a payment; someone reopening a paid link sees it settled. */
async function celebrate() {
  if (outcome.value !== 'succeeded' || !isPaid.value) return
  await nextTick()
  stampLands(seal.value, bill.value)
  receiptPrints(slip.value, -(slip.value?.offsetHeight ?? 120), 420)
}

const formatDate = (d: string | null | undefined) =>
  d ? new Date(d.slice(0, 10) + 'T00:00:00').toLocaleDateString(locale.value, { year: 'numeric', month: 'long', day: 'numeric' }) : ''

onMounted(async () => {
  try {
    const reference = route.query.reference as string | undefined
    if (reference && !cancelled.value) {
      checking.value = true
      const { data } = await PayLinkService.verify(token, reference)
      outcome.value = data.data.status
      summary.value = data.data.summary
    } else {
      const { data } = await PayLinkService.get(token)
      summary.value = data.data
    }
    email.value = summary.value?.invoice.to_email ?? ''
    name.value = summary.value?.invoice.to_name ?? ''
  } catch {
    missing.value = true
  } finally {
    loading.value = false
    checking.value = false
  }
  celebrate()
})

async function pay() {
  error.value = ''
  if (!/^\S+@\S+\.\S+$/.test(email.value.trim())) {
    error.value = t('pay.emailInvalid')
    return
  }
  starting.value = true
  try {
    const { data } = await PayLinkService.start(token, { email: email.value.trim(), name: name.value.trim() || undefined })
    window.location.href = data.data.checkout_url
  } catch (err) {
    error.value = apiError(err).message ?? t('pay.startFailed')
    starting.value = false
  }
}

async function checkAgain() {
  const reference = route.query.reference as string | undefined
  if (!reference) return
  checking.value = true
  checkFailed.value = false
  try {
    const { data } = await PayLinkService.verify(token, reference)
    outcome.value = data.data.status
    summary.value = data.data.summary
  } catch {
    checkFailed.value = true
  } finally {
    checking.value = false
  }
  celebrate()
}

</script>

<template>
  <div class="desk min-h-screen flex flex-col">
    <div v-if="loading" class="flex-1 grid place-items-center" role="status">
      <div class="text-center">
        <Icon icon="lucide:loader-2" class="w-7 h-7 animate-spin mx-auto" aria-hidden="true" />
        <p class="mt-3 text-base">{{ checking ? t('pay.checking') : t('share.loading') }}</p>
      </div>
    </div>

    <main v-else-if="missing" class="flex-1 grid place-items-center p-6">
      <div class="max-w-md">
        <h1 class="text-4xl font-extrabold tracking-tight">{{ t('pay.missingTitle') }}</h1>
        <p class="mt-3 text-lg">{{ t('pay.missingBody') }}</p>
      </div>
    </main>

    <main v-else-if="summary && inv" class="flex-1 w-full max-w-[1040px] mx-auto px-5 py-6 sm:py-10 grid content-start lg:content-center gap-x-16 gap-y-7 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
      <div class="lg:col-span-2 flex items-center gap-3">
        <img v-if="inv.logo_url" :src="inv.logo_url" alt="" width="48" height="48" class="mark object-contain p-1" />
        <span v-else class="mark" aria-hidden="true">{{ initials }}</span>
        <p class="leading-tight text-base"><b class="text-lg">{{ inv.from_name }}</b><br />{{ t('pay.sentYou') }}</p>
      </div>

      <div>
        <div ref="bill" class="bill" :class="{ settled: isPaid }">
          <div class="flex justify-between items-baseline gap-4 text-base">
            <b class="text-lg">{{ t('document.invoiceWord') }}</b><span class="font-mono break-all">{{ inv.number }}</span>
          </div>
          <h1 class="amount">{{ money(isPaid ? inv.total : owed, inv.currency) }}</h1>
          <p v-if="partPaid" class="text-base font-semibold" data-test="part-paid">{{ t('pay.partPaid', { paid: money(inv.amount_paid ?? 0, inv.currency), total: money(inv.total, inv.currency) }) }}</p>
          <p class="text-base">
            <template v-if="isPaid && inv.paid_at">{{ t('pay.paidOn', { date: formatDate(inv.paid_at) }) }}</template>
            <template v-else-if="!isPaid && inv.due_date">{{ t(isLate ? 'pay.wasDue' : 'pay.due', { date: formatDate(inv.due_date) }) }}</template>
          </p>
          <dl v-if="items.length" class="lines">
            <div v-for="(item, i) in items" :key="i"><dt>{{ item.description }}</dt><dd>{{ money(item.amount, inv.currency) }}</dd></div>
            <div v-if="moreItems > 0"><dt>{{ t('pay.moreItems', { n: moreItems }) }}</dt></div>
            <div v-if="inv.adjustment"><dt>{{ t(inv.adjustment > 0 ? 'document.tax' : 'document.discount') }}</dt><dd>{{ money(inv.adjustment, inv.currency) }}</dd></div>
          </dl>
          <div v-if="isPaid" ref="seal" class="seal"><PaperSeal :text="t('document.stamps.paid')" colour="#00803a" :who="inv.from_name ?? ''" :size="118" /></div>
        </div>
        <div v-if="isPaid" class="slot"><div ref="slip" class="slip torn-bottom">
          <b class="text-xl">{{ t('document.receiptWord') }}</b>
          <span>{{ t('pay.slip', { amount: money(inv.total, inv.currency), name: payer }) }}</span>
        </div></div>
      </div>

      <section class="self-center">
        <div v-if="isPaid" role="status">
          <h2 class="text-3xl font-extrabold tracking-tight">{{ t('pay.successTitle') }}</h2>
          <p class="mt-2 text-lg">{{ outcome === 'succeeded' ? t('pay.successBody') : t('pay.alreadyPaid') }}</p>
        </div>

        <div v-else-if="outcome === 'pending'" role="status">
          <h2 class="text-3xl font-extrabold tracking-tight">{{ t('pay.pendingTitle') }}</h2>
          <p class="mt-2 mb-5 text-lg">{{ t('pay.pendingBody') }}</p>
          <button type="button" class="go" :disabled="checking" @click="checkAgain">{{ checking ? t('pay.checking') : t('pay.checkAgain') }}</button>
          <p v-if="checkFailed" role="alert" class="problem mt-3">{{ t('pay.openFailed') }}</p>
        </div>

        <p v-else-if="!summary.payable" class="text-lg">{{ t(`pay.reasons.${summary.reason ?? 'unavailable'}`) }}</p>

        <form v-else novalidate @submit.prevent="pay">
          <p v-if="outcome === 'succeeded'" class="note" role="status">{{ t('pay.successTitle') }}. {{ t('pay.restOwed', { amount: money(owed, inv.currency) }) }}</p>
          <p v-if="outcome === 'failed' || cancelled" class="note" role="status">{{ outcome === 'failed' ? t('pay.failed') : t('pay.cancelled') }}</p>
          <label for="pay-email">{{ t('pay.email') }}</label>
          <input id="pay-email" v-model="email" type="email" required autocomplete="email" :aria-invalid="!!error" aria-describedby="pay-error" />
          <label for="pay-name" class="mt-4">{{ t('pay.name') }}</label>
          <input id="pay-name" v-model="name" type="text" autocomplete="name" />
          <p v-if="summary.charge?.converted" class="mt-4 text-base">
            {{ t('pay.converted', { amount: money(summary.charge.amount, summary.charge.currency), from: inv.currency, to: summary.charge.currency, rate: summary.charge.fx_rate }) }}
          </p>
          <p id="pay-error" role="alert" class="problem">{{ error }}</p>
          <button type="submit" class="go" :disabled="starting">
            {{ starting ? t('pay.starting') : t('pay.payButton', { amount: money(summary.charge?.amount ?? owed, summary.charge?.currency ?? inv.currency) }) }}
          </button>
          <p class="mt-4 text-base">{{ t('pay.processedBy', { provider: summary.provider === 'paystack' ? 'Paystack' : 'Bachs' }) }}</p>
        </form>
      </section>
    </main>

    <footer class="mt-auto px-6 py-6 flex items-center justify-center gap-2 text-sm">
      <FlowtaliLogo variant="icon" :size="20" /> {{ t('pay.footer') }}
    </footer>
  </div>
</template>

<style scoped>
.mark { display: grid; place-items: center; width: 48px; height: 48px; flex: none; border-radius: var(--radius-field); background: #fff; color: #08251b; font-size: 18px; font-weight: 800; }
.bill { position: relative; z-index: 1; min-height: 300px; padding: 24px 24px 30px; background: #fff; color: #08251b; border-radius: 2px; }
.amount { margin: 18px 0 4px; font-size: clamp(34px, 9.4vw, 54px); font-weight: 800; line-height: 1; letter-spacing: -0.045em; overflow-wrap: anywhere; }
.lines { margin-top: 18px; padding-top: 14px; border-top: 2px solid #08251b; display: grid; gap: 8px; font-size: 16px; line-height: 1.35; }
.lines > div { display: flex; justify-content: space-between; gap: 18px; }
.lines dd { font-variant-numeric: tabular-nums; white-space: nowrap; }

.settled { padding-bottom: 148px; }
.seal { position: absolute; right: 18px; bottom: 14px; }
.slot { overflow: hidden; margin: 0 14px; }
.slip { display: grid; gap: 2px; padding: 22px 18px 30px; background: #c9f0d6; color: #08251b; font-size: 16px; }
label { display: block; margin-bottom: 6px; font-size: 16px; font-weight: 700; }
input { width: 100%; min-height: 50px; padding: 8px 14px; border: 1.5px solid #fff; border-radius: var(--radius-field); background: #fff; color: #08251b; font-size: 17px; }
.problem { min-height: 26px; margin: 6px 0; font-size: 16px; font-weight: 600; color: #ffc2cb; }
.note { margin-bottom: 18px; padding: 12px 14px; border-radius: var(--radius-field); background: #15573f; font-size: 16px; }
.go { width: 100%; min-height: 56px; padding: 8px 16px; border-radius: var(--radius-full); background: #fff; color: #08251b; font-size: 18px; font-weight: 700; transition: background-color 0.15s; }
.go:hover:not(:disabled) { background: #c9f0d6; }
.go:disabled { opacity: 0.75; }
.desk :focus-visible { outline: 3px solid #fff; outline-offset: 3px; }
</style>
