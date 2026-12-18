<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { Icon } from '@iconify/vue'
import { useAuthStore } from '@/stores/auth'
import { useSubscriptionStore } from '@/stores/subscription'
import { useNotification } from '@/composables/notification'
import { usePermissions } from '@/composables/usePermissions'
import { SubscriptionService, type IPlanQuote, type ISubscription, type ISubscriptionPlan, type ISubscriptionTransaction } from '@/services/subscription.service'
import PlanChangeDialog from './PlanChangeDialog.vue'
import PriceToday from './PriceToday.vue'
import SavedCardDialog from './SavedCardDialog.vue'

const route    = useRoute()
const router   = useRouter()
const { t, locale } = useI18n()
const auth     = useAuthStore()
const subStore = useSubscriptionStore()
const { notify } = useNotification()
const { can } = usePermissions()

const orgId = computed(() => auth.getCurrentOrganization?.id ?? '')

type BillingTab = 'plans' | 'history'
const activeTab = ref<BillingTab>('plans')

// ── Plans ────────────────────────────────────────────────────────────────────
const plans             = ref<ISubscriptionPlan[]>([])
const recommendedCurrency = ref<'NGN' | 'USD'>('USD')
const billingInterval   = ref<'monthly' | 'annual'>('monthly')
const selectedCurrency  = ref<'NGN' | 'USD'>('USD')
const isLoadingPlans    = ref(true)

// ── Subscription ─────────────────────────────────────────────────────────────
const isInitializing  = ref(false)
const isCancelling    = ref(false)
const showCancelModal = ref(false)

// ── Payment method choice ────────────────────────────────────────────────────
type PaymentMethod = 'checkout' | 'card'
const pendingPlan        = ref<ISubscriptionPlan | null>(null)
const paymentMethod      = ref<PaymentMethod>('card')
const isTogglingAutoRenew = ref(false)

// ── Billing history ──────────────────────────────────────────────────────────
const transactions  = ref<ISubscriptionTransaction[]>([])
const txPage        = ref(1)
const txLastPage    = ref(1)
const isLoadingTx   = ref(false)

// ── Invoice download / view ───────────────────────────────────────────────────
const invoiceBusyId = ref<string | null>(null)

async function openInvoice(tx: ISubscriptionTransaction, disposition: 'inline' | 'attachment') {
  if (!orgId.value || invoiceBusyId.value) return
  invoiceBusyId.value = tx.id
  try {
    const res  = await SubscriptionService.getInvoice(orgId.value, tx.id, disposition)
    const blob = new Blob([res.data], { type: 'application/pdf' })
    const url  = URL.createObjectURL(blob)

    if (disposition === 'attachment') {
      const a   = document.createElement('a')
      a.href    = url
      a.download = `${tx.tx_ref.replace('ft-sub-', 'INV-').toUpperCase()}.pdf`
      document.body.appendChild(a)
      a.click()
      a.remove()
    } else {
      window.open(url, '_blank', 'noopener')
    }

    // Revoke after a tick so the new tab / download can consume the URL first.
    setTimeout(() => URL.revokeObjectURL(url), 60_000)
  } catch {
    notify(t('billing.toasts.invoiceFailed'), 'error')
  } finally {
    invoiceBusyId.value = null
  }
}

// ── Paystack callback handling ────────────────────────────────────────────────
const isVerifying = ref(false)

// Gateways append their own params to the callback URL (Paystack: trxref/reference,
// Bachs: checkout_id), sometimes with a second "?" — keep only our own value.
function queryFlag(key: string): string | undefined {
  const raw = route.query[key]
  return typeof raw === 'string' ? raw.split(/[?&#]/)[0] : undefined
}

async function handleCallbackRef() {
  const ref = queryFlag('ref')
  if (!ref || !orgId.value) return

  const isCardSetup = queryFlag('card_setup') === '1'
  const cancelled   = queryFlag('cancelled') === '1'
  router.replace({ query: {} })

  if (cancelled) {
    notify(t('billing.toasts.paymentCancelled'), 'info')
    return
  }

  isVerifying.value = true

  try {
    const res             = await SubscriptionService.verify(orgId.value, ref)
    subStore.subscription = res.data.data
    notify(isCardSetup ? t('billing.toasts.cardSaved') : t('billing.toasts.activated'), 'success')
    activeTab.value = 'plans'
  } catch (err: any) {
    notify(err?.response?.data?.message ?? t('billing.toasts.verifyFailed'), 'error')
  } finally {
    isVerifying.value = false
  }
}

async function loadPlans() {
  isLoadingPlans.value = true
  try {
    const country = navigator.language?.includes('-') ? navigator.language.split('-')[1] : undefined
    const res     = await SubscriptionService.getPlans(country)
    plans.value             = res.data.data.plans
    recommendedCurrency.value = res.data.data.recommended_currency
    selectedCurrency.value    = res.data.data.recommended_currency
  } catch {
    notify(t('billing.toasts.loadPlansFailed'), 'error')
  } finally {
    isLoadingPlans.value = false
  }
}

async function loadTransactions() {
  if (!orgId.value) return
  isLoadingTx.value = true
  try {
    const res       = await SubscriptionService.getTransactions(orgId.value, txPage.value)
    transactions.value = res.data.data.data
    txLastPage.value   = res.data.data.last_page
  } catch {
    notify(t('billing.toasts.loadHistoryFailed'), 'error')
  } finally {
    isLoadingTx.value = false
  }
}

// ── Paying with the saved card ───────────────────────────────────────────────
const savedCardPlan = ref<ISubscriptionPlan | null>(null)
const savedCard = computed(() => subStore.subscription?.saved_cards?.[selectedCurrency.value] ?? null)
// A card only works in the currency it was saved for.
const otherCurrencyCard = computed(() => {
  if (savedCard.value || !can('settings.update')) return null
  const other = selectedCurrency.value === 'NGN' ? 'USD' : 'NGN'
  return subStore.subscription?.saved_cards?.[other] ? other : null
})

// ── Changing plan ────────────────────────────────────────────────────────────
const canManage = computed(() => can('settings.update'))
const quote = ref<IPlanQuote | null>(null)
const changePlan = ref<ISubscriptionPlan | null>(null)
const quotingSlug = ref<string | null>(null)
const currentPlanName = computed(() => subStore.subscription?.plan?.name ?? 'Starter')
const onPaidPlan = computed(() => !!subStore.subscription?.is_active && !subStore.isStarter)
const nextPlan = computed(() => subStore.subscription?.next_plan ?? null)

/** The plan and interval that are running now: nothing to choose. */
function isRunning(plan: ISubscriptionPlan) {
  return currentPlanSlug.value === plan.slug && (!onPaidPlan.value || billingInterval.value === subStore.subscription?.billing_interval)
}

function isNext(plan: ISubscriptionPlan) {
  return nextPlan.value?.slug === plan.slug && nextPlan.value.interval === billingInterval.value
}

function isCheaper(plan: ISubscriptionPlan) {
  const current = plans.value.find((p) => p.slug === currentPlanSlug.value)
  return onPaidPlan.value && !!current && plan.prices[selectedCurrency.value].monthly < current.prices[selectedCurrency.value].monthly
}

function planButton(plan: ISubscriptionPlan) {
  if (plan.is_free) return t('billing.plan.downgradeFree')
  if (isNext(plan)) return t('billing.plan.startsLater', { date: formatDate(subStore.subscription?.current_period_end ?? '') })
  if (currentPlanSlug.value === plan.slug) return t(`billing.plan.switchInterval.${billingInterval.value}`)
  return t(isCheaper(plan) ? 'billing.plan.switchTo' : 'billing.plan.upgradeTo', { name: plan.name })
}

/** Starter isn't bought: the paid plan is cancelled and ends on its last day. */
function canChoose(plan: ISubscriptionPlan) {
  return plan.is_free ? onPaidPlan.value && subStore.subscription?.status !== 'cancelled' : !isNext(plan)
}

async function choosePlan(plan: ISubscriptionPlan) {
  if (plan.is_free) { showCancelModal.value = true; return }
  if (!orgId.value || quotingSlug.value) return
  quotingSlug.value = plan.slug
  try {
    const q = (await SubscriptionService.quote(orgId.value, { plan: plan.slug, interval: billingInterval.value, currency: selectedCurrency.value })).data.data
    quote.value = q
    if (q.later || q.amount === 0) changePlan.value = plan
    else if (savedCard.value) savedCardPlan.value = plan
    else openCheckoutChoice(plan)
  } catch {
    notify(t('billing.change.quoteFailed'), 'error')
  } finally {
    quotingSlug.value = null
  }
}

function openCheckoutChoice(plan: ISubscriptionPlan) {
  savedCardPlan.value = null
  paymentMethod.value = 'card'
  pendingPlan.value   = plan
}

function planChanged(subscription: ISubscription) {
  const planned = quote.value?.later
  subStore.subscription = subscription
  changePlan.value      = null
  transactions.value    = []
  notify(planned ? t('billing.change.planned') : t('billing.toasts.activated'), 'success')
}

const isKeeping = ref(false)
async function keepCurrentPlan() {
  if (!orgId.value || isKeeping.value) return
  isKeeping.value = true
  try {
    subStore.subscription = (await SubscriptionService.keepCurrentPlan(orgId.value)).data.data
    notify(t('billing.change.kept', { plan: currentPlanName.value }), 'success')
  } catch {
    notify(t('billing.change.failed'), 'error')
  } finally {
    isKeeping.value = false
  }
}

function upgraded(subscription: ISubscription) {
  subStore.subscription = subscription
  savedCardPlan.value   = null
  transactions.value    = []
  notify(t('billing.toasts.activated'), 'success')
}

// Prices, card or payment history may have changed behind this page.
function reloadBilling() {
  transactions.value = []
  return Promise.all([loadPlans(), subStore.load()]).then(preferCardCurrency)
}

// Start on the currency the saved card pays in, not the one guessed from the browser.
function preferCardCurrency() {
  const sub = subStore.subscription
  if (sub && !savedCard.value && sub.saved_cards?.[sub.billing_currency]) selectedCurrency.value = sub.billing_currency
}

async function upgrade() {
  if (!orgId.value || !pendingPlan.value) return
  isInitializing.value = true
  try {
    const res = await SubscriptionService.initialize(orgId.value, {
      plan:     pendingPlan.value.slug,
      interval: billingInterval.value,
      currency: selectedCurrency.value,
      redirect_url: window.location.origin,
      payment_method: paymentMethod.value,
    })
    if (res.data.data.payment_url) window.location.href = res.data.data.payment_url
    else {
      pendingPlan.value = null
      isInitializing.value = false
      reloadBilling()
    }
  } catch (err: any) {
    notify(err?.response?.data?.message ?? t('billing.toasts.initPaymentFailed'), 'error')
    isInitializing.value = false
  }
}

const isSettingUpCard = ref(false)

async function setupCard() {
  if (!orgId.value || isSettingUpCard.value) return
  isSettingUpCard.value = true
  try {
    const res = await SubscriptionService.setupCard(orgId.value, window.location.origin)
    window.location.href = res.data.data.payment_url
  } catch (err: any) {
    notify(err?.response?.data?.message ?? t('billing.toasts.cardSetupFailed'), 'error')
    isSettingUpCard.value = false
  }
}

async function toggleAutoRenew(enabled: boolean) {
  if (!orgId.value || isTogglingAutoRenew.value) return
  isTogglingAutoRenew.value = true
  try {
    const res             = await SubscriptionService.setAutoRenew(orgId.value, enabled)
    subStore.subscription = res.data.data
    notify(enabled ? t('billing.toasts.autoRenewOn') : t('billing.toasts.autoRenewOff'), 'success')
  } catch (err: any) {
    notify(err?.response?.data?.message ?? t('billing.toasts.autoRenewFailed'), 'error')
  } finally {
    isTogglingAutoRenew.value = false
  }
}

const cardLabel = computed(() => {
  const card = subStore.subscription?.card
  if (!card?.last4) return null
  const brand = card.brand ? card.brand.charAt(0).toUpperCase() + card.brand.slice(1) : t('billing.autoRenew.card')
  return `${brand} •••• ${card.last4}`
})

async function cancelSubscription() {
  if (!orgId.value) return
  isCancelling.value = true
  try {
    const res             = await SubscriptionService.cancel(orgId.value)
    subStore.subscription = res.data.data
    showCancelModal.value = false
    notify(t('billing.toasts.cancelled'), 'success')
  } catch (err: any) {
    notify(err?.response?.data?.message ?? t('billing.toasts.cancelFailed'), 'error')
  } finally {
    isCancelling.value = false
  }
}

watch(activeTab, (tab) => {
  if (tab === 'history' && transactions.value.length === 0) loadTransactions()
})

watch(txPage, loadTransactions)

onMounted(async () => {
  await reloadBilling()
  handleCallbackRef()
})

// ── Helpers ──────────────────────────────────────────────────────────────────
const currentPlanSlug = computed(() => subStore.subscription?.plan?.slug ?? 'starter')

function planPrice(plan: ISubscriptionPlan): string {
  const prices = plan.prices[selectedCurrency.value]
  return billingInterval.value === 'annual' ? prices.annual_per_month : prices.monthly_display
}

function annualSaving(plan: ISubscriptionPlan): string | null {
  if (plan.is_free || billingInterval.value !== 'annual') return null
  const prices    = plan.prices[selectedCurrency.value]
  const monthly12 = prices.monthly * 12
  const annual    = prices.annual
  if (monthly12 === 0 || annual === 0) return null
  const pct = Math.round(((monthly12 - annual) / monthly12) * 100)
  return pct > 0 ? t('billing.plan.save', { pct }) : null
}

function statusBadge(status: string) {
  const map: Record<string, string> = {
    active:    'bg-green-500/10 text-green-400 border-green-500/20',
    trial:     'bg-blue-500/10 text-blue-400 border-blue-500/20',
    past_due:  'bg-green-700/10 text-green-700 border-green-700/20',
    cancelled: 'bg-red-500/10 text-red-400 border-red-500/20',
    expired:   'bg-gray-500 text-gray-700 border-gray-500',
    pending:   'bg-green-700/10 text-green-700 border-green-700/20',
    completed: 'bg-green-500/10 text-green-400 border-green-500/20',
    failed:    'bg-red-500/10 text-red-400 border-red-500/20',
  }
  return 'text-xs font-semibold px-2 py-0.5 rounded-full border ' + (map[status] ?? map.expired)
}

function txTypeLabel(type: string) {
  const keys = ['new_subscription', 'renewal', 'upgrade', 'downgrade']
  return keys.includes(type) ? t('billing.txType.' + type) : type
}

function statusLabel(status: string) {
  const keys = ['active', 'trial', 'past_due', 'cancelled', 'expired', 'pending', 'completed', 'failed']
  return keys.includes(status) ? t('billing.statuses.' + status) : status
}

function formatDate(dt: string) {
  return new Date(dt).toLocaleDateString(locale.value, { month: 'short', day: 'numeric', year: 'numeric' })
}

function featureLabel(key: string, val: boolean | number | null): string {
  const labels: Record<string, string> = {
    invoices_per_month:       val === null ? t('billing.features.unlimitedInvoices')    : t('billing.features.invoicesPerMonth', { n: val }),
    receipts_per_month:       val === null ? t('billing.features.unlimitedReceipts')    : t('billing.features.receiptsPerMonth', { n: val }),
    letterheads_per_month:    val === null ? t('billing.features.unlimitedLetterheads') : t('billing.features.letterheadsPerMonth', { n: val }),
    projects_limit:           val === null ? t('billing.features.unlimitedProjects')    : t('billing.features.projectsLimit', { n: val }),
    team_members:             typeof val === 'number' && val > 1 ? t('billing.features.upToTeam', { n: val }) : t('billing.features.solo'),
    custom_branding:          t('billing.features.customBranding'),
    remove_flowtali_branding: t('billing.features.removeBranding'),
    all_currencies:           t('billing.features.allCurrencies'),
    all_letterhead_templates: t('billing.features.allTemplates'),
    stamp_watermark:          t('billing.features.stampWatermark'),
    priority_support:         t('billing.features.prioritySupport'),
    team_roles:               t('billing.features.teamRoles'),
    invoice_analytics:        t('billing.features.invoiceAnalytics'),
  }
  return labels[key] ?? key.replace(/_/g, ' ')
}
</script>

<template>
  <div class="p-4 md:p-6 space-y-5 min-h-full">

    <!-- Paywall notice: free trial ended / subscription required -->
    <div
      v-if="subStore.isPaywalled"
      class="flex items-start gap-3 bg-amber-500/10 border border-amber-500/30 rounded-xl px-4 py-3.5"
    >
      <Icon icon="lucide:lock" class="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
      <div>
        <p class="text-sm font-semibold text-gray-1000">
          {{ subStore.freeWindowExpired ? t('billing.paywall.trialEndedTitle') : t('billing.paywall.requiredTitle') }}
        </p>
        <p class="text-xs text-gray-700 mt-0.5">
          {{ subStore.freeWindowExpired ? t('billing.paywall.trialEndedBody') : t('billing.paywall.requiredBody') }}
        </p>
      </div>
    </div>

    <!-- Verifying overlay -->
    <div v-if="isVerifying" class="fixed inset-0 bg-gray-100/80 flex items-center justify-center z-50">
      <div class="bg-gray-200 border border-gray-400 rounded-2xl p-8 flex flex-col items-center gap-4 text-center max-w-sm mx-4">
        <Icon icon="lucide:loader-2" class="w-8 h-8 text-green-700 animate-spin" />
        <div>
          <p class="text-gray-1000 font-semibold">{{ t('billing.verifying') }}</p>
          <p class="text-gray-700 text-sm mt-1">{{ t('billing.verifyingDesc') }}</p>
        </div>
      </div>
    </div>

    <!-- Header -->
    <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
      <div>
        <h1 class="page-title">{{ t('billing.title') }}</h1>
        <p class="page-subtitle">{{ t('billing.subtitle') }}</p>
      </div>

      <!-- Current plan badge -->
      <div v-if="subStore.subscription" class="flex items-center gap-2 bg-gray-200 border border-gray-400 rounded-xl px-4 py-2.5">
        <Icon icon="lucide:zap" class="w-4 h-4 text-green-700 shrink-0" />
        <div>
          <div class="text-xs text-gray-700">{{ t('billing.currentPlan') }}</div>
          <div class="text-sm font-semibold text-gray-1000 capitalize">{{ subStore.subscription.plan?.name ?? 'Starter' }}</div>
        </div>
        <span :class="statusBadge(subStore.subscription.status)" class="ml-2">
          {{ statusLabel(subStore.subscription.status) }}
        </span>
      </div>
    </div>

    <!-- Active period banner (for paid plans) -->
    <div
      v-if="subStore.subscription?.current_period_end && !subStore.isStarter"
      class="bg-gray-200 border rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
      :class="subStore.subscription.status === 'cancelled' ? 'border-green-700/30' : 'border-gray-400'"
    >
      <div class="flex items-center gap-3">
        <Icon
          :icon="subStore.subscription.status === 'cancelled' ? 'lucide:alert-circle' : 'lucide:calendar-check'"
          class="w-4 h-4 shrink-0"
          :class="subStore.subscription.status === 'cancelled' ? 'text-green-700' : 'text-green-400'"
        />
        <div>
          <p class="text-sm text-gray-1000">
            <span v-if="subStore.subscription.status === 'cancelled'">
              {{ t('billing.period.cancelledUntil') }}
            </span>
            <span v-else-if="subStore.subscription.auto_renew">
              {{ subStore.subscription.billing_interval === 'annual' ? t('billing.period.renewsAnnual') : t('billing.period.renewsMonthly') }}
            </span>
            <span v-else>{{ t('billing.period.expiresOn') }}</span>
            {{ " " }}<span class="font-semibold">{{ formatDate(subStore.subscription.current_period_end) }}</span>
          </p>
          <p v-if="nextPlan" class="text-sm text-gray-1000 mt-0.5" data-test="next-plan">
            {{ t('billing.change.scheduled', { plan: nextPlan.name, interval: t(`billing.savedCard.${nextPlan.interval}`) }) }}
          </p>
          <p class="text-xs text-gray-700 mt-0.5">
            {{ t('billing.period.billingCurrency', { currency: subStore.subscription.billing_currency }) }}
            <template v-if="subStore.subscription.status !== 'cancelled'">
              <br>
              <span v-if="subStore.subscription.auto_renew" class="text-green-400">
                {{ t('billing.autoRenew.onWith', { card: cardLabel ?? t('billing.autoRenew.card') }) }}
              </span>
              <span v-else>{{ t('billing.autoRenew.off') }}</span>
            </template>
          </p>
        </div>
      </div>
      <div v-if="canManage" class="flex flex-wrap items-center gap-x-4 gap-y-2 lg:shrink-0">
        <button v-if="nextPlan" type="button" class="btn-ghost" :disabled="isKeeping" @click="keepCurrentPlan">{{ t('billing.change.keep', { plan: currentPlanName }) }}</button>
        <template v-if="['active', 'past_due', 'cancelled'].includes(subStore.subscription.status)">
          <button
            v-if="subStore.subscription.auto_renew"
            @click="toggleAutoRenew(false)"
            :disabled="isTogglingAutoRenew"
            class="text-xs text-gray-700 hover:text-gray-1000 transition-colors whitespace-nowrap disabled:opacity-50"
          >
            {{ t('billing.autoRenew.turnOff') }}
          </button>
          <button
            v-else-if="subStore.subscription.card"
            @click="toggleAutoRenew(true)"
            :disabled="isTogglingAutoRenew"
            class="text-xs text-green-400 hover:text-green-300 transition-colors whitespace-nowrap disabled:opacity-50"
          >
            {{ t('billing.autoRenew.turnOn', { card: cardLabel }) }}
          </button>
          <button
            @click="setupCard"
            :disabled="isSettingUpCard"
            :class="[
              'inline-flex items-center gap-1.5 text-xs transition-colors whitespace-nowrap disabled:opacity-50',
              subStore.subscription.card
                ? 'text-gray-700 hover:text-gray-1000'
                : 'font-semibold px-3 py-1.5 rounded-lg bg-green-700 hover:bg-green-800 text-bg-100',
            ]"
          >
            <Icon :icon="isSettingUpCard ? 'lucide:loader-2' : 'lucide:credit-card'" :class="['w-3.5 h-3.5', isSettingUpCard && 'animate-spin']" />
            {{ subStore.subscription.card ? t('billing.autoRenew.changeCard') : t('billing.autoRenew.addCard') }}
          </button>
        </template>
        <button
          v-if="subStore.subscription.status === 'active'"
          @click="showCancelModal = true"
          class="text-xs text-red-400 hover:text-red-400 transition-colors whitespace-nowrap"
        >
          {{ t('billing.period.cancelPlan') }}
        </button>
      </div>
    </div>

    <p v-if="subStore.subscription && !canManage" class="text-base text-gray-700">{{ t('billing.readOnly') }}</p>

    <!-- Tabs -->
    <div class="flex gap-1 bg-gray-200 border border-gray-400 rounded-xl p-1 w-fit">
      <button
        v-for="tab in [{ key: 'plans', label: t('billing.tabs.plans'), icon: 'lucide:zap' }, { key: 'history', label: t('billing.tabs.history'), icon: 'lucide:receipt' }]"
        :key="tab.key"
        @click="activeTab = tab.key as BillingTab"
        :class="[
          'flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-medium transition-colors',
          activeTab === tab.key
            ? 'bg-gray-400 text-gray-1000'
            : 'text-gray-700 hover:text-gray-1000',
        ]"
      >
        <Icon :icon="tab.icon" class="w-3.5 h-3.5" />
        {{ tab.label }}
      </button>
    </div>

    <!-- ── PLANS TAB ────────────────────────────────────────────── -->
    <template v-if="activeTab === 'plans'">

      <!-- Controls -->
      <div class="flex flex-wrap items-center gap-3">
        <!-- Interval toggle -->
        <div class="flex items-center gap-2 bg-gray-200 border border-gray-400 rounded-lg p-1">
          <button
            v-for="iv in [{ key: 'monthly', label: t('billing.interval.monthly') }, { key: 'annual', label: t('billing.interval.annual') }]"
            :key="iv.key"
            @click="billingInterval = iv.key as 'monthly' | 'annual'"
            :class="[
              'px-3 py-1.5 rounded text-xs font-medium transition-colors',
              billingInterval === iv.key ? 'bg-green-700 text-bg-100' : 'text-gray-700 hover:text-gray-1000',
            ]"
          >
            {{ iv.label }}
            <span v-if="iv.key === 'annual'" class="ml-1 text-xs opacity-70">-17%</span>
          </button>
        </div>

        <!-- Currency toggle -->
        <div class="flex items-center gap-2 bg-gray-200 border border-gray-400 rounded-lg p-1">
          <button
            v-for="cur in ['USD', 'NGN']"
            :key="cur"
            @click="selectedCurrency = cur as 'USD' | 'NGN'"
            :class="[
              'px-3 py-1.5 rounded text-xs font-medium transition-colors',
              selectedCurrency === cur ? 'bg-gray-500 text-gray-1000' : 'text-gray-700 hover:text-gray-1000',
            ]"
          >
            {{ cur }}
            <span v-if="cur === recommendedCurrency" class="ml-1 text-xs text-green-700">{{ t('billing.detected') }}</span>
          </button>
        </div>
      </div>

      <!-- Loading -->
      <div v-if="isLoadingPlans" class="flex items-center justify-center py-16">
        <Icon icon="lucide:loader-2" class="w-6 h-6 text-gray-700 animate-spin" />
      </div>

      <!-- Plan grid -->
      <div v-else class="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div
          v-for="plan in plans" :key="plan.slug"
          class="rounded-2xl p-6 border transition-all duration-200 relative"
          :class="[
            plan.slug === 'pro' ? 'border-green-700/30 bg-green-700/[0.03]' : 'bg-gray-200 border-gray-400',
            currentPlanSlug === plan.slug ? 'ring-1 ring-green-700/40' : '',
          ]"
        >

          <!-- Current plan badge -->
          <div v-if="currentPlanSlug === plan.slug" class="flex items-center gap-1.5 mb-3">
            <Icon icon="lucide:check-circle" class="w-3.5 h-3.5 text-green-400" />
            <span class="text-xs text-green-400 font-medium">{{ t('billing.plan.currentPlan') }}</span>
          </div>

          <div class="mb-4">
            <h3 class="text-gray-1000 font-semibold text-base">{{ plan.name }}</h3>
            <p class="text-gray-700 text-xs mt-0.5">{{ plan.description }}</p>
          </div>

          <!-- Price -->
          <div class="mb-5">
            <div class="flex items-end gap-1">
              <span class="text-3xl font-bold text-gray-1000">
                {{ plan.is_free ? t('billing.plan.free') : planPrice(plan) }}
              </span>
              <span v-if="!plan.is_free" class="text-gray-700 text-sm mb-0.5">{{ t('billing.plan.perMonth') }}</span>
            </div>
            <div v-if="billingInterval === 'annual' && !plan.is_free" class="text-xs text-gray-700 mt-1">
              {{ t('billing.plan.billedAnnual', { price: plan.prices[selectedCurrency].annual_display }) }}
              <span v-if="annualSaving(plan)" class="text-green-400 font-medium ml-1">{{ annualSaving(plan) }}</span>
            </div>
          </div>

          <!-- CTA -->
          <button
            v-if="canManage && !isRunning(plan)"
            @click="choosePlan(plan)"
            :disabled="isInitializing || !!quotingSlug || !canChoose(plan)"
            :class="[
              'w-full py-2.5 rounded-lg text-sm font-semibold transition-colors mb-5',
              plan.slug === 'pro'
                ? 'bg-green-700 hover:bg-green-800 text-bg-100 disabled:opacity-50'
                : 'bg-gray-400 hover:bg-gray-500 text-gray-1000 disabled:opacity-50',
            ]"
          >
            <Icon v-if="isInitializing || quotingSlug === plan.slug" icon="lucide:loader-2" class="w-3.5 h-3.5 animate-spin inline mr-1.5" aria-hidden="true" />
            {{ planButton(plan) }}
          </button>
          <div v-else-if="isRunning(plan)" class="w-full py-2.5 rounded-lg text-sm text-center text-gray-700 border border-gray-500 mb-5 cursor-default">
            {{ t('billing.plan.current') }}
          </div>

          <div class="border-t border-gray-400 pt-4 space-y-2.5">
            <template v-for="(val, key) in plan.features" :key="key">
              <div class="flex items-center gap-2 text-xs">
                <Icon
                  :icon="val === false || val === 0 ? 'lucide:x' : 'lucide:check'"
                  :class="val === false || val === 0 ? 'text-gray-500' : 'text-green-400'"
                  class="w-3.5 h-3.5 shrink-0"
                />
                <span :class="val === false || val === 0 ? 'text-gray-700' : 'text-gray-900'">
                  {{ featureLabel(String(key), val) }}
                </span>
              </div>
            </template>
          </div>
        </div>
      </div>
    </template>

    <!-- ── HISTORY TAB ──────────────────────────────────────────── -->
    <template v-else-if="activeTab === 'history'">
      <div v-if="isLoadingTx" class="flex items-center justify-center py-16">
        <Icon icon="lucide:loader-2" class="w-6 h-6 text-gray-700 animate-spin" />
      </div>

      <div v-else-if="transactions.length === 0" class="flex flex-col items-center justify-center py-16 text-center">
        <div class="w-12 h-12 rounded-full bg-gray-400 flex items-center justify-center mb-4">
          <Icon icon="lucide:receipt" class="w-6 h-6 text-gray-700" />
        </div>
        <p class="text-gray-700 text-sm">{{ t('billing.history.empty') }}</p>
        <p class="text-gray-700 text-xs mt-1">{{ t('billing.history.emptyHint') }}</p>
      </div>

      <div v-else class="bg-gray-200 border border-gray-400 rounded-xl overflow-hidden">
        <table class="w-full text-sm">
          <thead>
            <tr class="border-b border-gray-400">
              <th class="text-left text-xs text-gray-700 font-medium px-5 py-3">{{ t('billing.history.date') }}</th>
              <th class="text-left text-xs text-gray-700 font-medium px-5 py-3">{{ t('billing.history.type') }}</th>
              <th class="text-left text-xs text-gray-700 font-medium px-5 py-3">{{ t('billing.history.reference') }}</th>
              <th class="text-right text-xs text-gray-700 font-medium px-5 py-3">{{ t('billing.history.amount') }}</th>
              <th class="text-right text-xs text-gray-700 font-medium px-5 py-3">{{ t('billing.history.status') }}</th>
              <th class="text-right text-xs text-gray-700 font-medium px-5 py-3">{{ t('billing.history.invoice') }}</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-gray-400">
            <tr v-for="tx in transactions" :key="tx.id" class="hover:bg-gray-400/30 transition-colors">
              <td class="px-5 py-3.5 text-xs text-gray-700">{{ formatDate(tx.created_at) }}</td>
              <td class="px-5 py-3.5 text-xs text-gray-1000">{{ txTypeLabel(tx.type) }}</td>
              <td class="px-5 py-3.5">
                <span class="text-xs text-gray-700 font-mono">{{ tx.tx_ref }}</span>
              </td>
              <td class="px-5 py-3.5 text-right text-sm font-semibold text-gray-1000">{{ tx.formatted_amount }}</td>
              <td class="px-5 py-3.5 text-right">
                <span :class="statusBadge(tx.status)">{{ statusLabel(tx.status) }}</span>
              </td>
              <td class="px-5 py-3.5 text-right whitespace-nowrap">
                <template v-if="tx.status === 'completed'">
                  <button
                    @click="openInvoice(tx, 'inline')"
                    :disabled="invoiceBusyId === tx.id"
                    class="inline-flex items-center gap-1 text-xs font-medium text-green-400 hover:text-green-300 disabled:opacity-40 transition-colors"
                    :title="t('billing.history.viewInvoice')"
                  >
                    <Icon :icon="invoiceBusyId === tx.id ? 'lucide:loader-2' : 'lucide:eye'" :class="['w-3.5 h-3.5', invoiceBusyId === tx.id && 'animate-spin']" />
                    {{ t('billing.history.viewInvoice') }}
                  </button>
                  <button
                    @click="openInvoice(tx, 'attachment')"
                    :disabled="invoiceBusyId === tx.id"
                    class="inline-flex items-center gap-1 text-xs font-medium text-gray-700 hover:text-gray-1000 disabled:opacity-40 transition-colors ml-3"
                    :title="t('billing.history.downloadInvoice')"
                  >
                    <Icon icon="lucide:download" class="w-3.5 h-3.5" />
                    {{ t('billing.history.downloadInvoice') }}
                  </button>
                </template>
                <span v-else class="text-xs text-gray-700">—</span>
              </td>
            </tr>
          </tbody>
        </table>

        <!-- Pagination -->
        <div v-if="txLastPage > 1" class="flex items-center justify-between px-5 py-3 border-t border-gray-400">
          <button
            :disabled="txPage <= 1"
            @click="txPage--"
            class="text-xs text-gray-700 hover:text-gray-1000 disabled:opacity-30 transition-colors"
          >{{ t('billing.history.prev') }}</button>
          <span class="text-xs text-gray-700">{{ t('billing.history.page', { page: txPage, total: txLastPage }) }}</span>
          <button
            :disabled="txPage >= txLastPage"
            @click="txPage++"
            class="text-xs text-gray-700 hover:text-gray-1000 disabled:opacity-30 transition-colors"
          >{{ t('billing.history.next') }}</button>
        </div>
      </div>
    </template>

    <PlanChangeDialog
      v-if="changePlan && quote"
      :org-id="orgId" :plan="changePlan" :current-plan="currentPlanName" :interval="billingInterval" :currency="selectedCurrency" :quote="quote"
      @close="changePlan = null" @add-card="setupCard" @done="planChanged"
    />

    <SavedCardDialog
      v-if="savedCardPlan && savedCard && quote"
      :quote="quote" :org-id="orgId" :plan="savedCardPlan" :current-plan="currentPlanName"
      :interval="billingInterval" :currency="selectedCurrency" :card="savedCard"
      @close="savedCardPlan = null" @other-card="openCheckoutChoice(savedCardPlan)" @done="upgraded" @stale="reloadBilling"
    />

    <!-- ── Payment method modal ─────────────────────────────────── -->
    <Teleport to="body">
      <div v-if="pendingPlan" class="fixed inset-0 bg-gray-100/70 flex items-center justify-center z-50 p-4" @click.self="!isInitializing && (pendingPlan = null)">
        <div class="bg-gray-200 border border-gray-400 rounded-2xl p-6 max-w-md w-full space-y-4">
          <div>
            <h3 class="text-gray-1000 font-semibold text-sm">{{ t('billing.payMethod.title', { name: pendingPlan.name }) }}</h3>
            <PriceToday v-if="quote" class="mt-3" :quote="quote" :plan-name="pendingPlan.name" :current-plan="currentPlanName" :interval="billingInterval" />
          </div>

          <p v-if="otherCurrencyCard" class="text-base text-gray-900">{{ t('billing.savedCard.otherCurrency', { currency: otherCurrencyCard }) }}</p>

          <div class="space-y-2.5">
            <button
              v-for="opt in [
                { key: 'card', icon: 'lucide:credit-card', title: t('billing.payMethod.card.title'), desc: t('billing.payMethod.card.desc'), badge: t('billing.payMethod.card.badge') },
                { key: 'checkout', icon: 'lucide:wallet', title: t('billing.payMethod.checkout.title'), desc: selectedCurrency === 'NGN' ? t('billing.payMethod.checkout.desc') : t('billing.payMethod.checkout.descUsd'), badge: null },
              ]"
              :key="opt.key"
              type="button"
              @click="paymentMethod = opt.key as PaymentMethod"
              :class="[
                'w-full flex items-start gap-3 text-left rounded-xl border p-4 transition-colors',
                paymentMethod === opt.key ? 'border-green-700/60 bg-green-700/[0.06]' : 'border-gray-400 hover:border-gray-500',
              ]"
            >
              <Icon :icon="paymentMethod === opt.key ? 'lucide:circle-dot' : 'lucide:circle'" class="w-4 h-4 mt-0.5 shrink-0" :class="paymentMethod === opt.key ? 'text-green-400' : 'text-gray-700'" />
              <div class="flex-1 min-w-0">
                <div class="flex items-center gap-2">
                  <Icon :icon="opt.icon" class="w-3.5 h-3.5 text-gray-900" />
                  <span class="text-sm font-medium text-gray-1000">{{ opt.title }}</span>
                  <span v-if="opt.badge" class="text-xs font-semibold px-2 py-0.5 rounded-full bg-green-700 text-bg-100">{{ opt.badge }}</span>
                </div>
                <p class="text-xs text-gray-700 mt-1 leading-relaxed">{{ opt.desc }}</p>
              </div>
            </button>
          </div>

          <div class="flex gap-3 pt-1">
            <button
              @click="pendingPlan = null"
              :disabled="isInitializing"
              class="flex-1 py-2 rounded-lg bg-gray-400 hover:bg-gray-500 text-gray-900 text-sm transition-colors disabled:opacity-50"
            >
              {{ t('billing.payMethod.back') }}
            </button>
            <button
              @click="upgrade"
              :disabled="isInitializing"
              class="flex-1 py-2 rounded-lg bg-green-700 hover:bg-green-800 text-bg-100 text-sm font-semibold transition-colors disabled:opacity-50"
            >
              <Icon v-if="isInitializing" icon="lucide:loader-2" class="w-3.5 h-3.5 animate-spin inline mr-1" />
              {{ t('billing.payMethod.continue') }}
            </button>
          </div>
        </div>
      </div>
    </Teleport>

    <!-- ── Cancel modal ─────────────────────────────────────────── -->
    <Teleport to="body">
      <div v-if="showCancelModal" class="fixed inset-0 bg-gray-100/70 flex items-center justify-center z-50 p-4">
        <div class="bg-gray-200 border border-gray-400 rounded-2xl p-6 max-w-sm w-full space-y-4">
          <div class="flex items-center gap-3">
            <div class="w-10 h-10 rounded-full bg-red-500/10 flex items-center justify-center">
              <Icon icon="lucide:alert-triangle" class="w-5 h-5 text-red-400" />
            </div>
            <div>
              <h3 class="text-gray-1000 font-semibold text-sm">{{ t('billing.cancelModal.title') }}</h3>
              <p class="text-gray-700 text-xs mt-0.5">{{ t('billing.cancelModal.subtitle') }}</p>
            </div>
          </div>
          <p class="text-gray-700 text-xs leading-relaxed">
            {{ t('billing.cancelModal.body') }}
          </p>
          <div class="flex gap-3 pt-1">
            <button
              @click="showCancelModal = false"
              class="flex-1 py-2 rounded-lg bg-gray-400 hover:bg-gray-500 text-gray-900 text-sm transition-colors"
            >
              {{ t('billing.cancelModal.keep') }}
            </button>
            <button
              @click="cancelSubscription"
              :disabled="isCancelling"
              class="flex-1 py-2 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 text-sm font-semibold transition-colors disabled:opacity-50"
            >
              <Icon v-if="isCancelling" icon="lucide:loader-2" class="w-3.5 h-3.5 animate-spin inline mr-1" />
              {{ isCancelling ? t('billing.cancelModal.cancelling') : t('billing.cancelModal.confirm') }}
            </button>
          </div>
        </div>
      </div>
    </Teleport>
  </div>
</template>

