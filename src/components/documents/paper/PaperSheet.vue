<script setup lang="ts">
/** Draws an invoice or a receipt in its design. */
import { computed, type Component } from 'vue'
import { useI18n } from 'vue-i18n'
import type { PaperDoc } from './model'
import { amountInWords } from './words'
import PaperFrame from './PaperFrame.vue'
import PaperLines from './PaperLines.vue'
import PaperTotals from './PaperTotals.vue'
import PaperBanks from './PaperBanks.vue'
import PaperSign from './PaperSign.vue'
import PaperSeal from './PaperSeal.vue'
import PaperPay from './PaperPay.vue'
import PaperQr from './PaperQr.vue'
import PaperPart from './PaperPart.vue'
import PaperParty from './PaperParty.vue'
import PaperFoot from './PaperFoot.vue'
import InvoiceCatalogue from './designs/InvoiceCatalogue.vue'
import InvoiceExport from './designs/InvoiceExport.vue'
import InvoiceFolio from './designs/InvoiceFolio.vue'
import InvoiceHeadline from './designs/InvoiceHeadline.vue'
import InvoiceStages from './designs/InvoiceStages.vue'
import InvoiceStatement from './designs/InvoiceStatement.vue'
import ReceiptCertificate from './designs/ReceiptCertificate.vue'
import ReceiptRent from './designs/ReceiptRent.vue'
import ReceiptTag from './designs/ReceiptTag.vue'
import ReceiptThanks from './designs/ReceiptThanks.vue'
import ReceiptTicket from './designs/ReceiptTicket.vue'

const props = withDefaults(defineProps<{
  doc: PaperDoc
  zoom?: number
  fit?: boolean
  grow?: boolean
  thumbnail?: boolean
}>(), { zoom: 1, fit: false, grow: false, thumbnail: false })

const { t, locale } = useI18n()

const KNOWN = ['classic', 'modern', 'minimal', 'bold', 'executive', 'trade']
/** Designs drawn in a file of their own. */
const OWN: Record<PaperDoc['kind'], Record<string, Component>> = {
  invoice: { catalogue: InvoiceCatalogue, headline: InvoiceHeadline, statement: InvoiceStatement, stages: InvoiceStages, folio: InvoiceFolio, export: InvoiceExport },
  receipt: { thanks: ReceiptThanks, certificate: ReceiptCertificate, rent: ReceiptRent, ticket: ReceiptTicket, tag: ReceiptTag },
}
const own = computed(() => OWN[props.doc.kind][props.doc.design])
const design = computed(() => {
  if (own.value) return props.doc.design
  if (KNOWN.includes(props.doc.design)) return props.doc.design
  if (props.doc.kind === 'receipt' && ['till', 'book'].includes(props.doc.design)) return props.doc.design
  return 'classic'
})

const isInvoice = computed(() => props.doc.kind === 'invoice')
const title = computed(() => {
  if (isInvoice.value) return t('document.invoiceWord')
  return props.doc.isPart ? t('document.partTitle') : t('document.receiptWord')
})
/** The number this paper is about: what to pay, or what was received. */
const headline = computed(() => (isInvoice.value ? props.doc.total : props.doc.received))
const toLabel = computed(() => (isInvoice.value ? t('document.billTo') : t('document.receivedFrom')))

/** The facts every design needs, blanks dropped. */
const facts = computed(() => {
  const d = props.doc
  const all = isInvoice.value
    ? [
        { label: t('document.issued'), value: d.issued },
        { label: t('document.due'), value: d.due },
        { label: t('document.poNumber'), value: d.po },
      ]
    : [
        { label: t('document.paidOn'), value: d.paidOn },
        { label: t('document.paidBy'), value: d.method },
        { label: t('document.reference'), value: d.reference },
      ]
  return all.filter(f => f.value)
})
const contactLines = computed(() => [props.doc.from.email, props.doc.from.phone, props.doc.from.website].filter(Boolean))
const oneLineAddress = computed(() => props.doc.from.address.replace(/\s*\n\s*/g, ', '))

const time = computed(() => props.doc.lines.filter(l => l.isTime))
const goods = computed(() => props.doc.lines.filter(l => !l.isTime))
const splitTrade = computed(() => time.value.length > 0 && goods.value.length > 0)

const words = computed(() => amountInWords(props.doc.receivedValue, props.doc.currency, locale.value))
const being = computed(() => props.doc.lines.map(l => l.title).filter(s => s !== '—').join(', '))
</script>

<template>
  <PaperFrame
    :design="design" :zoom="zoom" :fit="fit" :grow="grow" :thumbnail="thumbnail"
    :accent="doc.accent" :accent-text="doc.accentText" :on-accent="doc.onAccent" :font="doc.font"
    :watermark="design === 'till' ? '' : doc.watermark"
  >
    <component :is="own" v-if="own" :doc="doc" />

    <!-- ═══ Classic ═══ -->
    <template v-else-if="design === 'classic'">
      <div v-if="doc.topBar" class="top-bar"></div>
      <header class="row between top">
        <div class="brand">
          <img v-if="doc.from.logo" :src="doc.from.logo" alt="">
          <div>
            <p class="name">{{ doc.from.name }}</p>
            <p class="small mut">
              <template v-if="doc.from.tagline">{{ doc.from.tagline }}<br></template>
              <span class="pre">{{ doc.from.address }}</span>
              <template v-for="c in contactLines" :key="c"><br>{{ c }}</template>
            </p>
          </div>
        </div>
        <div class="right"><h1>{{ title }}</h1><p class="no">{{ doc.number }}</p></div>
      </header>
      <dl class="facts">
        <div v-for="f in facts" :key="f.label"><dt>{{ f.label }}</dt><dd>{{ f.value }}</dd></div>
        <div class="key"><dt>{{ isInvoice ? t('document.totalDue') : t('document.amountReceived') }}</dt><dd>{{ headline }}</dd></div>
      </dl>
      <section class="to"><p class="mut">{{ toLabel }}</p><PaperParty :doc="doc" /></section>
      <PaperLines :lines="doc.lines" />
      <div class="row between after">
        <p class="notes pre">{{ doc.notes }}</p>
        <div class="sums"><PaperTotals :doc="doc" /><PaperPart :doc="doc" /></div>
      </div>
      <div class="bottom">
        <div class="row between end"><PaperBanks :doc="doc" /><PaperSign :doc="doc" /></div>
        <PaperPay :doc="doc" :size="66" />
        <PaperFoot :doc="doc" />
      </div>
    </template>

    <!-- ═══ Modern, invoice: coloured side panel ═══ -->
    <template v-else-if="design === 'modern' && isInvoice">
      <div class="panel">
        <img v-if="doc.from.logo" :src="doc.from.logo" alt="" class="logo">
        <div><b class="name">{{ doc.from.name }}</b>
          <p class="small"><template v-if="doc.from.tagline">{{ doc.from.tagline }}<br></template><span class="pre">{{ doc.from.address }}</span><template v-for="c in contactLines" :key="c"><br>{{ c }}</template></p></div>
        <div><span class="small">{{ t('document.billTo') }}</span><PaperParty :doc="doc" /></div>
        <div v-if="doc.po"><span class="small">{{ t('document.poNumber') }}</span><br><b>{{ doc.po }}</b></div>
        <div v-if="doc.payUrl" class="panel-end"><PaperQr :value="doc.payUrl" :size="122" :label="t('document.scanToPay')" /><p class="small">{{ t('document.scanToPay') }}</p></div>
      </div>
      <div class="main">
        <h1>{{ title }}</h1>
        <dl class="trio">
          <div><dt>{{ t('document.number') }}</dt><dd>{{ doc.number }}</dd></div>
          <div v-if="doc.issued"><dt>{{ t('document.issued') }}</dt><dd>{{ doc.issued }}</dd></div>
          <div v-if="doc.due"><dt>{{ t('document.due') }}</dt><dd>{{ doc.due }}</dd></div>
        </dl>
        <PaperLines :lines="doc.lines" layout="short" />
        <PaperTotals v-if="doc.sums.length" :doc="doc" hide-total />
        <div class="grand-box"><span>{{ t('document.totalToPay') }}</span><b>{{ doc.total }}</b></div>
        <PaperSign :doc="doc" />
        <div class="bottom">
          <div class="duo small"><PaperBanks :doc="doc" stack /><div v-if="doc.notes"><b>{{ t('document.notes') }}</b><p class="pre">{{ doc.notes }}</p></div></div>
          <p v-if="doc.payUrl" class="small url"><a :href="doc.payUrl" target="_blank" rel="noopener">{{ doc.payUrl.replace(/^https?:\/\//, '') }}</a></p>
          <PaperFoot :doc="doc" />
        </div>
      </div>
    </template>

    <!-- ═══ Modern, receipt: the amount on a coloured band ═══ -->
    <template v-else-if="design === 'modern'">
      <header class="band">
        <div class="row between"><div class="row mid"><img v-if="doc.from.logo" :src="doc.from.logo" alt="" class="logo"><b class="name">{{ doc.from.name }}</b></div><span>{{ t('document.receiptWord') }} {{ doc.number }}</span></div>
        <p class="lead">{{ doc.isPart ? t('document.partReceived') : t('document.paymentReceived') }}</p>
        <h1>{{ headline }}</h1>
      </header>
      <div class="main receipt">
        <p class="from">{{ t('document.receivedFrom') }} <b>{{ doc.to.name }}<template v-if="doc.to.company">, {{ doc.to.company }}</template></b></p>
        <dl class="kv"><div v-for="f in facts" :key="f.label"><dt>{{ f.label }}</dt><dd>{{ f.value }}</dd></div></dl>
        <PaperLines :lines="doc.lines" layout="short" />
        <PaperTotals :doc="doc" />
        <PaperPart :doc="doc" />
        <p v-if="doc.notes" class="small pre notes">{{ doc.notes }}</p>
        <div class="bottom">
          <div class="row between end"><p class="small mut"><span class="pre">{{ doc.from.address }}</span><template v-for="c in contactLines" :key="c"><br>{{ c }}</template></p><PaperSign :doc="doc" :seal-size="132" /></div>
          <PaperFoot :doc="doc" />
        </div>
      </div>
    </template>

    <!-- ═══ Minimal ═══ -->
    <template v-else-if="design === 'minimal'">
      <header class="row between mid"><div class="row mid"><img v-if="doc.from.logo" :src="doc.from.logo" alt="" class="logo"><p class="name">{{ doc.from.name }}</p></div><p>{{ doc.from.tagline }}</p></header>
      <h1>{{ headline }}</h1>
      <p class="sub">{{ isInvoice ? (doc.due ? t('document.invoiceDueLine', { number: doc.number, date: doc.due }) : `${title} ${doc.number}`) : t('document.receiptLine', { number: doc.number, date: doc.paidOn }) }}</p>
      <div class="trio">
        <div><span class="mut">{{ toLabel }}</span><PaperParty :doc="doc" /></div>
        <div v-if="isInvoice"><span class="mut">{{ t('document.issued') }}</span><br>{{ doc.issued }}</div>
        <div v-else-if="doc.method"><span class="mut">{{ t('document.paidBy') }}</span><br>{{ doc.method }}</div>
        <div v-if="doc.po || doc.reference"><span class="mut">{{ doc.po ? t('document.poNumber') : t('document.reference') }}</span><br>{{ doc.po || doc.reference }}</div>
      </div>
      <PaperLines :lines="doc.lines" />
      <PaperTotals :doc="doc" /><PaperPart :doc="doc" />
      <div class="bottom">
        <PaperSign :doc="doc" />
        <PaperPay :doc="doc" :size="70" />
        <div class="duo small"><PaperBanks :doc="doc" stack /><div><template v-for="c in contactLines" :key="c">{{ c }}<br></template>{{ oneLineAddress }}<p v-if="doc.notes" class="pre">{{ doc.notes }}</p></div></div>
        <PaperFoot :doc="doc" />
      </div>
    </template>

    <!-- ═══ Bold, with a slip to return ═══ -->
    <template v-else-if="design === 'bold'">
      <header class="band">
        <div class="row between mid"><div class="row mid"><img v-if="doc.from.logo" :src="doc.from.logo" alt="" class="logo"><b class="name">{{ doc.from.name }}</b></div><span>{{ isInvoice ? t('document.invoiceWord') : t('document.receiptWord') }} {{ doc.number }}</span></div>
        <h1 :class="{ long: headline.length > 11, longer: headline.length > 15 }">{{ headline }}</h1>
        <p class="lead">{{ isInvoice ? (doc.due ? t('document.dueOn', { date: doc.due }) : t('document.totalToPay')) : (doc.isPart ? t('document.partReceived') : t('document.paymentReceived')) }}</p>
      </header>
      <div class="main">
        <div class="trio">
          <div><span class="mut">{{ toLabel }}</span><PaperParty :doc="doc" /></div>
          <div v-for="f in facts.filter(x => x.label !== t('document.due'))" :key="f.label"><span class="mut">{{ f.label }}</span><br><b>{{ f.value }}</b></div>
        </div>
        <PaperLines :lines="doc.lines" />
        <PaperTotals :doc="doc" /><PaperPart :doc="doc" />
        <p v-if="doc.notes" class="notes pre">{{ doc.notes }}</p>
        <div class="bottom"><PaperSign :doc="doc" /><p class="small mut">{{ [oneLineAddress, ...contactLines].filter(Boolean).join(', ') }}</p><PaperFoot :doc="doc" /></div>
      </div>
      <div v-if="isInvoice && (doc.payUrl || doc.banks.length || doc.links.length)" class="slip">
        <p class="small mut">{{ doc.payUrl ? t('document.slipScan') : t('document.slip') }}</p>
        <div class="row">
          <PaperQr v-if="doc.payUrl" :value="doc.payUrl" :size="112" :label="t('document.scanToPay')" />
          <div class="slip-grid"><div>{{ t('document.invoiceWord') }}<br><b>{{ doc.number }}</b></div><div>{{ t('document.table.amount') }}<br><b>{{ doc.total }}</b></div><PaperBanks :doc="doc" /></div>
        </div>
      </div>
    </template>

    <!-- ═══ Executive ═══ -->
    <template v-else-if="design === 'executive'">
      <header class="center">
        <img v-if="doc.from.logo" :src="doc.from.logo" alt="" class="logo">
        <p class="name">{{ doc.from.name }}</p>
        <p class="small">{{ [doc.from.tagline, oneLineAddress, ...contactLines].filter(Boolean).join(', ') }}</p>
      </header>
      <div class="double"></div>
      <div class="row between top">
        <div><p class="mut">{{ toLabel }}</p><PaperParty :doc="doc" /></div>
        <dl class="kv"><div><dt>{{ isInvoice ? t('document.invoiceWord') : t('document.receiptWord') }}</dt><dd>{{ doc.number }}</dd></div><div v-for="f in facts" :key="f.label"><dt>{{ f.label }}</dt><dd>{{ f.value }}</dd></div></dl>
      </div>
      <h1>{{ title }}</h1>
      <div v-if="!isInvoice" class="received"><span>{{ doc.isPart ? t('document.thisPayment') : t('document.amountReceived') }}</span><b>{{ headline }}</b></div>
      <PaperPart :doc="doc" />
      <PaperLines :lines="doc.lines" />
      <div class="row between after"><p class="notes pre small">{{ doc.notes }}</p><div class="sums"><PaperTotals :doc="doc" /></div></div>
      <div class="bottom"><div class="row between end"><PaperBanks :doc="doc" /><PaperSign :doc="doc" /></div><PaperPay :doc="doc" :size="66" /><PaperFoot :doc="doc" /></div>
    </template>

    <!-- ═══ Trade ═══ -->
    <template v-else-if="design === 'trade'">
      <header class="band"><div class="plate"><img v-if="doc.from.logo" :src="doc.from.logo" alt="" class="logo"><div><b class="name">{{ doc.from.name }}</b><br>{{ [oneLineAddress, doc.from.phone, doc.from.email].filter(Boolean).join(', ') }}</div></div></header>
      <div class="main">
        <div class="row between base"><h1>{{ title }}</h1><b class="no">{{ doc.number }}</b></div>
        <div class="cells">
          <div><span>{{ t('document.customer') }}</span><b>{{ doc.to.name }}</b><template v-if="doc.to.company">{{ doc.to.company }}</template></div>
          <div v-if="doc.to.address"><span>{{ t('document.address') }}</span><b>{{ doc.to.address.replace(/\s*\n\s*/g, ', ') }}</b></div>
          <div v-if="doc.to.phone || doc.to.email"><span>{{ t('document.contact') }}</span><b>{{ doc.to.phone || doc.to.email }}</b></div>
          <div v-for="f in facts" :key="f.label"><span>{{ f.label }}</span><b>{{ f.value }}</b></div>
        </div>
        <template v-if="splitTrade">
          <div class="box"><PaperLines :lines="time" :title="t('document.labour')" :qty-title="t('document.time')" /></div>
          <div class="box"><PaperLines :lines="goods" :title="t('document.parts')" /></div>
        </template>
        <div v-else class="box"><PaperLines :lines="doc.lines" /></div>
        <div class="row between after">
          <p class="notes pre">{{ doc.notes }}</p>
          <div class="sums"><PaperTotals :doc="doc" hide-total /><div class="to-pay"><span>{{ isInvoice ? t('document.totalToPay') : t('document.amountReceived') }}</span><b>{{ headline }}</b></div><PaperPart :doc="doc" /></div>
        </div>
        <div class="bottom"><div class="row between end"><PaperBanks :doc="doc" /><PaperSign :doc="doc" /></div><PaperPay :doc="doc" :size="88" /><PaperFoot :doc="doc" /></div>
      </div>
    </template>

    <!-- ═══ Till slip ═══ -->
    <div v-else-if="design === 'till'" class="slip-paper">
      <div class="center"><img v-if="doc.from.logo" :src="doc.from.logo" alt="" class="logo"><b class="name">{{ doc.from.name }}</b><br><span class="pre">{{ doc.from.address }}</span><template v-if="doc.from.phone"><br>{{ doc.from.phone }}</template></div>
      <hr>
      <div class="pair"><span>{{ t('document.receiptWord') }}</span><span>{{ doc.number }}</span></div>
      <div class="pair"><span>{{ t('document.date') }}</span><span>{{ doc.paidOn }}</span></div>
      <div v-if="doc.to.name !== '—'" class="pair"><span>{{ t('document.customer') }}</span><span>{{ doc.to.name }}</span></div>
      <hr>
      <div v-for="(l, i) in doc.lines" :key="i" class="item">{{ l.title }}<div class="pair"><span>&nbsp;&nbsp;{{ l.qty }} x {{ l.rate }}</span><span>{{ l.amount }}</span></div></div>
      <hr>
      <div v-for="(s, i) in doc.sums" :key="`s${i}`" class="pair"><span>{{ s.label }}</span><span>{{ s.value }}</span></div>
      <div class="pair big"><span>{{ t('document.total') }}</span><span>{{ doc.total }}</span></div>
      <template v-if="doc.receivedValue !== doc.totalValue || doc.balanceValue > 0">
        <div class="pair"><span>{{ t('document.thisPayment') }}</span><span>{{ doc.received }}</span></div>
        <div v-if="doc.balanceValue > 0" class="pair"><span>{{ t('document.stillToPay') }}</span><span>{{ doc.balance }}</span></div>
      </template>
      <template v-if="doc.method || doc.reference"><hr>
        <div v-if="doc.method" class="pair"><span>{{ t('document.paidBy') }}</span><span>{{ doc.method }}</span></div>
        <div v-if="doc.reference" class="pair"><span>{{ t('document.reference') }}</span><span class="ref">{{ doc.reference }}</span></div>
      </template>
      <div v-if="doc.seal" class="center seal"><PaperSeal :text="doc.seal.text" :colour="doc.seal.colour" :who="doc.from.name" :date="doc.sealDate" :size="112" :tilt="-8" /></div>
      <template v-if="doc.notes || doc.footer || doc.tag"><hr>
        <p v-if="doc.notes" class="center pre">{{ doc.notes }}</p><p v-if="doc.footer" class="center">{{ doc.footer }}</p><p v-if="doc.tag" class="center">{{ t('document.generatedShort') }}</p>
      </template>
    </div>

    <!-- ═══ Receipt book ═══ -->
    <template v-else>
      <div class="stub"><b>{{ t('document.counterfoil') }}</b>
        <span>{{ t('document.number') }}<br><b class="red">{{ doc.number }}</b></span><span>{{ t('document.date') }}<br><b>{{ doc.paidOn }}</b></span>
        <span>{{ t('document.receivedFrom') }}<br><b>{{ doc.to.name }}</b></span><span>{{ t('document.table.amount') }}<br><b>{{ doc.received }}</b></span></div>
      <div class="leaf">
        <div class="row between top"><div class="row mid"><img v-if="doc.from.logo" :src="doc.from.logo" alt="" class="logo"><div><b class="name">{{ doc.from.name }}</b><br><span class="small">{{ oneLineAddress }}</span></div></div>
          <div class="right"><h1>{{ t('document.officialReceipt') }}</h1><span class="red no">{{ doc.number }}</span></div></div>
        <div class="fills">
          <div><p class="fill wide"><span>{{ t('document.receivedFrom') }}</span><i>{{ doc.to.name }}</i></p><p class="fill"><span>{{ t('document.date') }}</span><i>{{ doc.paidOn }}</i></p></div>
          <p class="fill"><span>{{ t('document.sumOf') }}</span><i>{{ words }}</i></p>
          <p class="fill"><span>{{ t('document.being') }}</span><i>{{ being }}</i></p>
          <div><p class="fill"><span>{{ t('document.paidBy') }}</span><i>{{ doc.method }}</i></p><p class="fill"><span>{{ doc.balanceValue > 0 ? t('document.stillToPay') : t('document.reference') }}</span><i>{{ doc.balanceValue > 0 ? doc.balance : doc.reference }}</i></p></div>
        </div>
        <div class="row between end book-end"><div class="sum">{{ doc.received }}</div>
          <PaperSeal v-if="doc.seal" :text="doc.seal.text" :colour="doc.seal.colour" :who="doc.from.name" :date="doc.sealDate" :size="116" />
          <div class="sign-line"><img v-if="doc.signature" :src="doc.signature" alt=""><span>{{ t('document.forCompany', { name: doc.from.name }) }}</span></div></div>
      </div>
    </template>
  </PaperFrame>
</template>
