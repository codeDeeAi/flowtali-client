<script setup lang="ts">
/** Confirms an upgrade paid with the card on file, then follows the payment until it is settled. */
import { computed, onBeforeUnmount, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { Icon } from '@iconify/vue'
import AppDialog from '@/components/ui/AppDialog.vue'
import PriceToday from './PriceToday.vue'
import { formatMoney } from '@/utils/money'
import { SubscriptionService, type IPlanQuote, type ISavedCard, type ISubscription, type ISubscriptionPlan, type IUpgradeResult } from '@/services/subscription.service'

const props = defineProps<{
  orgId: string
  plan: ISubscriptionPlan
  currentPlan: string
  interval: 'monthly' | 'annual'
  currency: 'NGN' | 'USD'
  card: ISavedCard
  quote: IPlanQuote
}>()
const emit = defineEmits<{ close: []; otherCard: []; done: [subscription: ISubscription]; stale: [] }>()
const { t, te, locale } = useI18n()

type Step = 'confirm' | 'charging' | 'pending' | 'failed' | 'unknown'
const step = ref<Step>(props.card.expired ? 'failed' : 'confirm')
const reason = ref(props.card.expired ? 'expired_card' : '')

const amount = computed(() => formatMoney(props.quote.amount / 100, props.currency, locale.value))
const cardName = computed(() => {
  const brand = props.card.brand ? props.card.brand.charAt(0).toUpperCase() + props.card.brand.slice(1) : t('billing.autoRenew.card')
  return t('billing.savedCard.cardEnding', { brand, last4: props.card.last4 })
})
const problem = computed(() => {
  const key = `billing.savedCard.reasons.${reason.value}`
  return te(key) ? t(key) : t('billing.savedCard.reasons.declined')
})
// These are not about the card, so another card would not help.
const cardHelps = computed(() => !['price_changed', 'card_changed', 'payment_in_progress', 'not_an_upgrade'].includes(reason.value))

const title = computed(() => ({
  confirm: t('billing.savedCard.title', { plan: props.plan.name }),
  charging: t('billing.savedCard.title', { plan: props.plan.name }),
  pending: t('billing.savedCard.pendingTitle'),
  failed: t('billing.savedCard.failedTitle'),
  unknown: t('billing.savedCard.unknownTitle'),
})[step.value])

const open = computed({
  get: () => true,
  set: (value) => {
    if (value || step.value === 'charging') return
    if (step.value !== 'confirm') emit('stale')
    emit('close')
  },
})

const CHECK_EVERY = 3000
const CHECKS = 12
let timer: ReturnType<typeof setTimeout> | undefined
let gone = false
onBeforeUnmount(() => { gone = true; clearTimeout(timer) })

function take(result: IUpgradeResult, checksLeft: number) {
  if (gone) return
  if (result.state === 'succeeded') return emit('done', result.subscription)
  if (result.state === 'failed') {
    reason.value = result.reason ?? 'declined'
    step.value = 'failed'
    return
  }
  step.value = 'pending'
  const reference = result.reference
  if (!reference || checksLeft <= 0) return
  timer = setTimeout(async () => {
    try {
      take((await SubscriptionService.upgradeStatus(props.orgId, reference)).data.data, checksLeft - 1)
    } catch {
      take(result, checksLeft - 1)
    }
  }, CHECK_EVERY)
}

async function pay() {
  if (step.value !== 'confirm') return
  step.value = 'charging'
  try {
    const res = await SubscriptionService.upgrade(props.orgId, {
      plan: props.plan.slug,
      interval: props.interval,
      currency: props.currency,
      confirmed_amount: props.quote.amount,
      confirmed_last4: props.card.last4 ?? '',
    })
    take(res.data.data, CHECKS)
  } catch (err) {
    // Turned away before anything was charged; any other error leaves it open.
    const status = (err as { response?: { status?: number } }).response?.status ?? 0
    if ([403, 422, 429].includes(status)) {
      reason.value = 'unavailable'
      step.value = 'failed'
    } else {
      step.value = 'unknown'
    }
  }
}
</script>

<template>
  <AppDialog v-model="open" :title="title" @submit="pay">
    <div v-if="step === 'confirm' || step === 'charging'">
      <PriceToday :quote="quote" :plan-name="plan.name" :current-plan="currentPlan" :interval="interval">
        <div class="flex items-baseline justify-between gap-4">
          <dt class="text-gray-700">{{ t('billing.autoRenew.card') }}</dt>
          <dd class="font-semibold text-right">{{ cardName }}</dd>
        </div>
      </PriceToday>
      <p class="mt-5 text-base text-gray-700 text-pretty">{{ t(`billing.savedCard.terms.${interval}`) }}</p>
    </div>
    <p v-else class="text-base text-pretty" :role="step === 'failed' ? 'alert' : 'status'">
      <template v-if="step === 'pending'">{{ t('billing.savedCard.pendingText') }}</template>
      <template v-else-if="step === 'unknown'">{{ t('billing.savedCard.unknownText') }}</template>
      <template v-else>{{ problem }} {{ t('billing.savedCard.nothingCharged', { plan: currentPlan }) }}</template>
    </p>

    <template #actions>
      <template v-if="step === 'confirm' || step === 'charging'">
        <button type="button" class="btn-ghost" :disabled="step === 'charging'" @click="emit('otherCard')">{{ t('billing.savedCard.other') }}</button>
        <button type="submit" class="btn-primary" :disabled="step === 'charging'">
          <Icon v-if="step === 'charging'" icon="lucide:loader-2" class="w-5 h-5 animate-spin" aria-hidden="true" />
          {{ step === 'charging' ? t('billing.savedCard.paying') : t('billing.savedCard.pay', { amount }) }}
        </button>
      </template>
      <template v-else>
        <button type="button" :class="step === 'failed' && cardHelps ? 'btn-ghost' : 'btn-primary'" @click="open = false">{{ t('common.dialog.close') }}</button>
        <button v-if="step === 'failed' && cardHelps" type="button" class="btn-primary" @click="emit('otherCard')">{{ t('billing.savedCard.other') }}</button>
      </template>
    </template>
  </AppDialog>
</template>
