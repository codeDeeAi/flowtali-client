<script setup lang="ts">
/** Thank-you: the receipt is a sentence, on A5. */
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import type { PaperDoc } from '../model'
import PaperFoot from '../PaperFoot.vue'
import PaperPart from '../PaperPart.vue'
import PaperSign from '../PaperSign.vue'
import PaperTotals from '../PaperTotals.vue'

const props = defineProps<{ doc: PaperDoc }>()
const { t } = useI18n()
const named = computed(() => props.doc.to.name !== '—')
/** One line for the whole sum would only say the amount again. */
const oneThing = computed(() => props.doc.lines.length === 1 && !props.doc.sums.length && props.doc.receivedValue === props.doc.totalValue)
</script>

<template>
  <div v-if="doc.topBar" class="top-bar"></div>
  <header class="row mid"><img v-if="doc.from.logo" :src="doc.from.logo" alt="" class="logo"><b class="name">{{ doc.from.name }}</b></header>
  <i18n-t :keypath="named ? 'document.thanksNamed' : 'document.thanks'" tag="h1" scope="global">
    <template #name>{{ doc.to.name }}</template><template #date><span class="keep">{{ doc.paidOn }}</span></template><template #amount><strong>{{ doc.received }}</strong></template>
  </i18n-t>
  <div class="given">
    <p v-if="oneThing">{{ t('document.being') }} <b>{{ doc.lines[0]?.title }}</b></p>
    <template v-else>
      <p v-for="(l, i) in doc.lines" :key="i" class="row between"><span>{{ l.title }}<span v-if="l.qty !== '1'" class="mut each">{{ t('document.qtyAtRate', { qty: l.qty, rate: l.rate }) }}</span></span><span class="num">{{ l.amount }}</span></p>
      <PaperTotals :doc="doc" /><PaperPart :doc="doc" />
    </template>
  </div>
  <p v-if="doc.notes" class="pre thanks-note">{{ doc.notes }}</p>
  <div class="bottom">
    <PaperSign :doc="doc" :seal-size="104" />
    <div class="duo small">
      <p>{{ t('document.receiptWord') }} {{ doc.number }}<template v-if="doc.method"><br>{{ t('document.paidBy') }}: {{ doc.method }}</template><template v-if="doc.reference"><br>{{ t('document.reference') }}: {{ doc.reference }}</template><template v-if="doc.to.company"><br>{{ doc.to.company }}</template></p>
      <p><span class="pre">{{ doc.from.address }}</span><template v-for="c in [doc.from.email, doc.from.phone, doc.from.website].filter(Boolean)" :key="c"><br>{{ c }}</template></p>
    </div>
    <PaperFoot :doc="doc" />
  </div>
</template>
