<script setup lang="ts">
/** What a plan costs today, with the unused days of the current plan taken off. */
import { useI18n } from 'vue-i18n'
import type { IPlanQuote } from '@/services/subscription.service'
import { formatMoney } from '@/utils/money'

defineProps<{ quote: IPlanQuote; planName: string; currentPlan: string; interval: 'monthly' | 'annual' }>()
const { t, locale } = useI18n()
const money = (minor: number, currency: string) => formatMoney(minor / 100, currency, locale.value)
</script>

<template>
  <dl class="grid gap-3 text-base">
    <div class="flex items-baseline justify-between gap-4">
      <dt class="text-gray-700">{{ planName }}, {{ t(`billing.savedCard.${interval}`) }}</dt>
      <dd class="font-semibold tabular-nums whitespace-nowrap">{{ money(quote.price, quote.currency) }}</dd>
    </div>
    <div v-if="quote.credit" class="flex items-baseline justify-between gap-4" data-test="credit">
      <dt class="text-gray-700">{{ t('billing.change.credit', { plan: currentPlan }) }}</dt>
      <dd class="font-semibold tabular-nums whitespace-nowrap">{{ money(-quote.credit, quote.currency) }}</dd>
    </div>
    <div class="flex items-baseline justify-between gap-4">
      <dt class="text-gray-700">{{ t('billing.savedCard.today') }}</dt>
      <dd class="text-[28px] leading-none font-extrabold tabular-nums" data-test="amount">{{ money(quote.amount, quote.currency) }}</dd>
    </div>
    <slot />
  </dl>
</template>
