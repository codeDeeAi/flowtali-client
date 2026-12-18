<script setup lang="ts">
/** A plan change that needs no payment today: it waits for the renewal, or unused days cover it. */
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import AppDialog from '@/components/ui/AppDialog.vue'
import { SubscriptionService, type IPlanQuote, type ISubscription, type ISubscriptionPlan } from '@/services/subscription.service'
import { formatMoney } from '@/utils/money'
import PriceToday from './PriceToday.vue'

const props = defineProps<{
  orgId: string
  plan: ISubscriptionPlan
  currentPlan: string
  interval: 'monthly' | 'annual'
  currency: 'NGN' | 'USD'
  quote: IPlanQuote
}>()
const emit = defineEmits<{ close: []; addCard: []; done: [subscription: ISubscription] }>()
const { t, locale } = useI18n()

const saving = ref(false)
const problem = ref('')
const day = (iso: string) => new Date(iso).toLocaleDateString(locale.value, { day: 'numeric', month: 'long', year: 'numeric' })
const open = computed({ get: () => true, set: (value) => { if (!value && !saving.value) emit('close') } })
const price = computed(() => formatMoney(props.quote.price / 100, props.quote.currency, locale.value))

async function confirm() {
  if (saving.value) return
  if (props.quote.needs_card) return emit('addCard')
  saving.value = true
  problem.value = ''
  try {
    if (props.quote.later) {
      emit('done', (await SubscriptionService.changeAtRenewal(props.orgId, { plan: props.plan.slug, interval: props.interval })).data.data)
      return
    }
    const res = await SubscriptionService.initialize(props.orgId, {
      plan: props.plan.slug, interval: props.interval, currency: props.currency, redirect_url: window.location.origin,
    })
    // The price moved while this was open: don't send anyone to pay what they didn't agree to.
    if (res.data.data.payment_url) throw new Error('price changed')
    emit('done', (await SubscriptionService.getSubscription(props.orgId)).data.data)
  } catch {
    problem.value = t('billing.change.failed')
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <AppDialog v-model="open" :title="t('billing.plan.switchTo', { name: plan.name })" @submit="confirm">
    <template v-if="quote.later">
      <p class="text-base text-pretty">{{ t('billing.change.later', { current: currentPlan, plan: plan.name, date: day(quote.starts_at) }) }}</p>
      <p class="mt-3 text-base text-gray-700 text-pretty">{{ t(`billing.change.laterPrice.${interval}`, { price }) }}</p>
      <p v-if="quote.needs_card" class="mt-3 text-base font-semibold text-pretty">{{ t('billing.change.needsCard') }}</p>
    </template>
    <template v-else>
      <PriceToday :quote="quote" :plan-name="plan.name" :current-plan="currentPlan" :interval="interval" />
      <p class="mt-5 text-base text-gray-700 text-pretty">{{ t('billing.change.covered', { plan: plan.name, date: day(quote.renews_at) }) }}</p>
    </template>
    <p v-if="problem" role="alert" class="mt-4 text-base font-semibold text-red-400">{{ problem }}</p>
    <template #actions>
      <button type="button" class="btn-ghost" :disabled="saving" @click="open = false">{{ t('billing.change.keep', { plan: currentPlan }) }}</button>
      <button type="submit" class="btn-primary" :disabled="saving">
        {{ quote.needs_card ? t('billing.autoRenew.addCard') : saving ? t('billing.change.saving') : t('billing.plan.switchTo', { name: plan.name }) }}
      </button>
    </template>
  </AppDialog>
</template>
