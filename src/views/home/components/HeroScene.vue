<script setup lang="ts">
/** An invoice gets its paid stamp, then the receipt prints out from under it. */
import { onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { animate } from 'animejs'
import { usePaperMotion } from '@/composables/usePaperMotion'

const { t } = useI18n()
const { allowed, stampLands, receiptPrints } = usePaperMotion()
const sheet = ref<HTMLElement | null>(null)
const stamp = ref<HTMLElement | null>(null)
const slip = ref<HTMLElement | null>(null)

const items = [['item1', '1,500.00'], ['item2', '650.00'], ['item3', '250.00']] as const

onMounted(() => {
  if (!allowed()) return
  stampLands(stamp.value, sheet.value, 700)
  const circle = document.querySelector<SVGPathElement>('[data-circle]')
  if (circle) animate(circle, { strokeDasharray: ['0 1', '1 0'], duration: 620, delay: 1000, ease: 'inOut(3)' })
  receiptPrints(slip.value, -230, 1150)
})
</script>

<template>
  <div class="scene" aria-hidden="true">
    <div class="slip-place">
      <div ref="slip" class="slip torn-bottom">
        <p class="text-2xl font-extrabold tracking-tight">{{ t('home.scene.receipt') }}</p>
        <p class="font-mono text-sm">RCT-0031</p>
        <p class="mt-5">{{ t('home.scene.from') }}<br><b>Harbour Café</b></p>
        <p class="mt-4 text-2xl font-extrabold tracking-tight tabular-nums">$2,400.00</p>
        <p class="text-sm">{{ t('home.scene.for') }}</p>
      </div>
    </div>
    <div class="sheet-place">
      <div ref="sheet" class="sheet">
        <div class="flex justify-between gap-3">
          <div><p class="text-3xl font-extrabold tracking-tight leading-none">{{ t('home.scene.invoice') }}</p><p class="mt-1 font-mono text-sm">INV-0042</p></div>
          <p class="text-sm text-right leading-snug">Studio Adé<br>{{ t('home.scene.due') }}</p>
        </div>
        <p class="mt-6">{{ t('home.scene.billedTo') }} <b>Harbour Café</b></p>
        <div class="my-4 py-4 border-y-2 border-[var(--color-ink)] grid gap-2.5">
          <p v-for="[k, n] in items" :key="k" class="flex justify-between gap-3"><span>{{ t(`home.scene.${k}`) }}</span><span class="tabular-nums">{{ n }}</span></p>
        </div>
        <p class="flex justify-between items-baseline"><b>{{ t('home.scene.total') }}</b><span class="text-3xl font-extrabold tracking-tight tabular-nums">$2,400.00</span></p>
        <div class="mt-5 h-16 flex items-center"><span class="rotate-[-9deg]"><span ref="stamp" class="stamp">{{ t('home.scene.paid') }}</span></span></div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.scene { position: relative; width: 100%; max-width: 560px; height: 520px; margin-inline: auto; color: var(--color-ink); }
.sheet-place { position: absolute; left: 0; top: 0; width: max(64%, 262px); transform: rotate(-2deg); }
.sheet { background: #fff; padding: 28px 26px 22px; border-radius: 3px; box-shadow: 0 18px 40px -18px rgb(0 0 0 / 0.45); }
.slip-place { position: absolute; right: 0; bottom: 0; width: 50%; min-width: 210px; transform: rotate(3deg); }
.slip { background: #c9f0d6; padding: 40px 14px 36px 92px; }
.stamp { display: inline-block; padding: 5px 16px 2px; border: 4px solid #006b34; border-radius: 8px; color: #006b34; font-size: 32px; line-height: 1.2; font-weight: 800; }
@media (max-width: 480px) { .slip { padding-left: 34px; padding-top: 64px; } .scene { height: 560px; } }
</style>
