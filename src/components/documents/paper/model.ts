/**
 * One shape for everything printed. Invoices and receipts are mapped onto it
 * here, so a design only decides where things go, never how they are computed.
 */
import type { IInvoice, IInvoiceBankAccount, IInvoiceItem } from '@/services/invoice.service'
import type { ReceiptDocModel } from '@/components/receipt/receiptDocument'
import type { IRentMonth } from '@/services/receipt.service'
import { asText, onColour } from './colour'
import { RECEIPT_DESIGNS, designFont } from './designs'

type T = (key: string, named?: Record<string, unknown>) => string

export interface PaperLine {
  title: string
  detail: string
  qty: string
  rate: string
  amount: string
  isTime: boolean
  image: string
  /** Facts only some designs print. */
  value: number
  count: number
  date: string
  stageTotal: number
  stageBefore: number
  marks: string
  code: string
  weight: number
}
export interface PaperBank {
  heading: string
  rows: { label: string; value: string; mono: boolean }[]
}
export interface PaperDoc {
  kind: 'invoice' | 'receipt'
  design: string
  number: string
  currency: string
  accent: string
  accentText: string
  onAccent: string
  font: string
  from: { name: string; tagline: string; email: string; phone: string; website: string; address: string; logo: string }
  to: { name: string; company: string; email: string; phone: string; address: string }
  issued: string
  /** Short form of the issue or payment date, for the stamp. */
  sealDate: string
  due: string
  paidOn: string
  method: string
  reference: string
  po: string
  lines: PaperLine[]
  /** Subtotal, discount and taxes; empty when they would only repeat the total. */
  sums: { label: string; value: string }[]
  total: string
  totalValue: number
  /** Receipts: what was received, and what is left. */
  received: string
  receivedValue: number
  balance: string
  balanceValue: number
  earlierValue: number
  earlier: string
  isPart: boolean
  payUrl: string
  banks: PaperBank[]
  links: { label: string; value: string }[]
  notes: string
  footer: string
  signature: string
  seal: { text: string; colour: string } | null
  watermark: string
  topBar: boolean
  footerLine: boolean
  tag: boolean
  terms: string
  /** What the chosen design asks for beyond the usual fields. */
  details: Record<string, string | null | undefined>
  /** Payments recorded against an invoice, for running accounts. */
  payments: { date: string | null; amount: number }[]
  rentMonths: IRentMonth[]
  paidIso: string
  money: (n: number) => string
  day: (iso: string | null | undefined, weekday?: boolean) => string
  shortDay: (iso: string | null | undefined) => string
}

const CURRENCY_SYMBOLS: Record<string, string> = {
  USD: '$', EUR: '€', GBP: '£', NGN: '₦', CAD: 'CA$', AUD: 'A$',
  JPY: '¥', INR: '₹', ZAR: 'R', CHF: 'Fr ', AED: 'د.إ ',
}

export const moneyFormatter = (currency: string, locale: string) => {
  const sym = CURRENCY_SYMBOLS[currency] ?? `${currency} `
  return (n: number | null | undefined) =>
    (Number(n ?? 0) < 0 ? '−' : '') + sym
    + Math.abs(Number(n ?? 0)).toLocaleString(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

/** "€12,480.00" → "€12,480": cents say nothing in a headline when there are none. */
export const short = (amount: string) => amount.replace(/[.,]00(?!\d)/, '')

/** Type size that keeps a line inside a width. `ratio` is the face's average letter width. */
export const fitText = (text: string, width: number, most: number, ratio: number) =>
  Math.min(most, Math.floor(width / (Math.max(text.length, 1) * ratio)))

export const formatPaperDate = (d: string | null | undefined, locale: string, options: Intl.DateTimeFormatOptions = { year: 'numeric', month: 'long', day: 'numeric' }) => {
  if (!d) return ''
  const [y, m, day] = d.slice(0, 10).split('-')
  if (!y || !m || !day) return d
  return new Date(+y, +m - 1, +day).toLocaleDateString(locale, options)
}

/** Short enough to sit inside a stamp. */
export const formatSealDate = (d: string | null | undefined, locale: string) => {
  if (!d) return ''
  const [y, m, day] = d.slice(0, 10).split('-')
  if (!y || !m || !day) return ''
  return new Date(+y, +m - 1, +day).toLocaleDateString(locale, { year: 'numeric', month: 'short', day: 'numeric' })
}

const dates = (locale: string) => ({
  day: (d: string | null | undefined, weekday = false) =>
    formatPaperDate(d, locale, { year: 'numeric', month: 'long', day: 'numeric', ...(weekday ? { weekday: 'long' as const } : {}) }),
  shortDay: (d: string | null | undefined) => formatPaperDate(d, locale, { month: 'short', day: 'numeric' }),
})

const TIME_UNITS = new Set(['hr', 'hrs', 'hour', 'hours', 'day', 'days'])
const PLAIN_UNITS = new Set(['', 'item', 'items'])

function toLines(
  items: IInvoiceItem[],
  money: (n: number) => string,
  locale: string,
): PaperLine[] {
  return items.map(item => {
    const [title = '', ...rest] = (item.description || '').split('\n')
    const unit = (item.unit ?? '').trim()
    const qty = Number(item.qty).toLocaleString(locale, { maximumFractionDigits: 2 })
    return {
      title: title || '—',
      detail: rest.join('\n').trim(),
      qty: PLAIN_UNITS.has(unit.toLowerCase()) ? qty : `${qty} ${unit}`,
      rate: money(item.rate),
      amount: money(Number(item.qty) * Number(item.rate)),
      isTime: TIME_UNITS.has(unit.toLowerCase()),
      image: item.image_url ?? '',
      value: Number(item.qty) * Number(item.rate) || 0,
      count: Number(item.qty) || 0,
      date: item.date?.slice(0, 10) ?? '',
      stageTotal: Number(item.stage_total) || 0,
      stageBefore: Number(item.stage_before) || 0,
      marks: item.marks ?? '',
      code: item.hs_code ?? '',
      weight: Number(item.weight) || 0,
    }
  })
}

function toSums(
  t: T,
  money: (n: number) => string,
  o: {
    subtotal: number
    discountAmt: number
    discount: number
    discountType: string
    taxes: { label: string; rate: number; type?: string }[]
  },
) {
  const rows: { label: string; value: string }[] = []
  if (o.discount > 0) {
    const pct = o.discountType === 'percent' ? ` (${Number(o.discount)}%)` : ''
    rows.push({ label: t('document.discount') + pct, value: money(-o.discountAmt) })
  }
  const base = o.subtotal - o.discountAmt
  for (const tax of o.taxes) {
    const rate = Number(tax.rate)
    if (!(rate > 0)) continue
    const flat = tax.type === 'flat'
    rows.push({ label: tax.label + (flat ? '' : ` (${rate}%)`), value: money(flat ? rate : base * rate / 100) })
  }
  if (rows.length) rows.unshift({ label: t('document.subtotal'), value: money(o.subtotal) })
  return rows
}

// ─── Bank accounts ──────────────────────────────────────────────────────────
const BANK_FIELDS = ['bank_name', 'account_name', 'account_number', 'sort_code', 'iban', 'swift'] as const
const hasBankContent = (b: IInvoiceBankAccount) => BANK_FIELDS.some(f => (b[f] ?? '').toString().trim() !== '')

/**
 * `list` is the normalised set; older responses and the editor may only carry
 * the flat from_bank_* fields, which still print as a single account.
 */
function toBanks(t: T, list: IInvoiceBankAccount[], flat: IInvoiceBankAccount): PaperBank[] {
  let banks = list.filter(hasBankContent)
  if (!banks.length && hasBankContent(flat)) banks = [flat]
  return banks.map((b, i) => {
    // People often name an account after its currency: don't print "NGN, NGN".
    const parts = [b.label, b.currency].map(v => (v ?? '').trim()).filter(Boolean)
    const same = new Set(parts.map(v => v.toUpperCase())).size === 1
    const named = same ? parts[0]! : parts.join(', ')
    return {
      heading: named || (banks.length > 1 ? t('document.accountN', { n: i + 1 }) : t('document.bankTransfer')),
      rows: [
        { label: t('document.bankInline.bank'), value: b.bank_name ?? '', mono: false },
        { label: t('document.bankInline.name'), value: b.account_name ?? '', mono: false },
        { label: t('document.bankInline.account'), value: b.account_number ?? '', mono: true },
        { label: t('document.bankInline.sortCode'), value: b.sort_code ?? '', mono: true },
        { label: t('document.bankInline.iban'), value: b.iban ?? '', mono: true },
        { label: t('document.bankInline.swift'), value: b.swift ?? '', mono: true },
      ].filter(r => r.value.trim() !== ''),
    }
  })
}

function accentSet(accent: string | null | undefined) {
  const a = accent || '#0b3b2a'
  return { accent: a, accentText: asText(a), onAccent: onColour(a) }
}

export function invoiceToPaper(doc: IInvoice, t: T, locale: string): PaperDoc {
  const money = moneyFormatter(doc.currency, locale)
  const design = doc.theme || 'classic'
  const total = Number(doc.totals.total)
  return {
    kind: 'invoice',
    design,
    number: doc.number,
    currency: doc.currency,
    ...accentSet(doc.accent_color),
    font: designFont(design, doc.font_family),
    from: {
      name: doc.from_name || t('document.yourBusiness'),
      tagline: doc.from_tagline ?? '', email: doc.from_email ?? '', phone: doc.from_phone ?? '',
      website: doc.from_website ?? '', address: doc.from_address ?? '',
      logo: doc.show_logo ? doc.logo_url ?? '' : '',
    },
    to: {
      name: doc.to_name || doc.to_company || '—',
      company: doc.to_name ? doc.to_company ?? '' : '',
      email: doc.to_email ?? '', phone: doc.to_phone ?? '', address: doc.to_address ?? '',
    },
    issued: formatPaperDate(doc.issue_date, locale),
    sealDate: formatSealDate(doc.issue_date, locale),
    due: formatPaperDate(doc.due_date, locale),
    paidOn: formatPaperDate(doc.paid_at, locale),
    method: '', reference: '',
    po: doc.po_number ?? '',
    lines: toLines(doc.items, money, locale),
    sums: toSums(t, money, {
      subtotal: doc.totals.subtotal, discountAmt: doc.totals.discount_amt,
      discount: Number(doc.discount), discountType: doc.discount_type, taxes: doc.taxes ?? [],
    }),
    total: money(total), totalValue: total,
    received: '', receivedValue: 0, balance: '', balanceValue: 0, earlier: '', earlierValue: 0, isPart: false,
    payUrl: doc.pay_url ?? '',
    banks: doc.show_bank_details
      ? toBanks(t, doc.bank_accounts ?? [], {
          bank_name: doc.from_bank_name, account_name: doc.from_bank_account_name,
          account_number: doc.from_bank_account_number, sort_code: doc.from_bank_sort_code, iban: doc.from_bank_iban,
        })
      : [],
    links: doc.show_bank_details
      ? (doc.payment_links ?? []).filter(l => l.value).map(l => ({ label: l.type, value: l.value }))
      : [],
    notes: doc.show_notes ? doc.notes ?? '' : '',
    footer: doc.footer_text ?? '',
    signature: doc.signature_url ?? '',
    seal: doc.stamp ? { text: doc.stamp, colour: asText(doc.stamp_color || '#5a5f66') } : null,
    watermark: doc.show_watermark ? doc.watermark_text ?? '' : '',
    topBar: doc.show_top_bar, footerLine: doc.show_footer_line, tag: doc.show_flowtali_tag,
    terms: doc.payment_terms ?? '', details: doc.details ?? {}, payments: doc.payments ?? [], rentMonths: [],
    paidIso: doc.paid_at?.slice(0, 10) ?? '', money, ...dates(locale),
  }
}

const BUILT_IN_STAMPS: Record<string, string> = { 'PAID': '#00733a', 'PARTIALLY PAID': '#8a4b00', 'UNPAID': '#b3142f' }
const OWES = ['UNPAID', 'PARTIALLY PAID']

export function receiptToPaper(form: ReceiptDocModel, t: T, locale: string, stampColour?: string | null): PaperDoc {
  const money = moneyFormatter(form.currency, locale)
  // An invoice-only design can arrive here from the invoice being receipted.
  const design = (RECEIPT_DESIGNS as readonly string[]).includes(form.theme) ? form.theme : 'classic'
  const subtotal = form.items.reduce((s, i) => s + Number(i.qty) * Number(i.rate), 0)
  const discountAmt = form.discountType === 'percent' ? subtotal * Number(form.discount) / 100 : Number(form.discount)
  const taxes = form.taxes.reduce(
    (s, tax) => s + (tax.type === 'flat' ? Number(tax.rate) : (subtotal - discountAmt) * Number(tax.rate) / 100), 0)
  const total = subtotal - discountAmt + taxes
  const stated = OWES.includes(form.stamp) && form.balanceDue > 0 ? form.balanceDue : 0
  const received = form.amountPaid != null ? Number(form.amountPaid) : total
  // A saved balance wins: it knows about payments made before this one.
  const balance = stated || Math.max(0, Math.round((total - received) * 100) / 100)
  const earlier = Math.max(0, Math.round((total - received - balance) * 100) / 100)
  const isPart = form.stamp !== 'UNPAID' && balance > 0 && received > 0
  const stampLabel = form.stamp in BUILT_IN_STAMPS
    ? t(`document.stamps.${form.stamp === 'PAID' ? 'paid' : form.stamp === 'UNPAID' ? 'unpaid' : 'part'}`)
    : form.stamp
  return {
    kind: 'receipt',
    design,
    number: form.number,
    currency: form.currency,
    ...accentSet(form.accentColor),
    font: designFont(design, form.fontFamily),
    from: {
      name: form.fromName || t('document.yourBusiness'),
      tagline: form.fromTagline, email: form.fromEmail, phone: form.fromPhone,
      website: form.fromWebsite, address: form.fromAddress, logo: form.showLogo ? form.logoUrl : '',
    },
    to: {
      name: form.toName || form.toCompany || '—',
      company: form.toName ? form.toCompany : '',
      email: form.toEmail, phone: form.toPhone, address: form.toAddress,
    },
    issued: formatPaperDate(form.issueDate, locale),
    sealDate: formatSealDate(form.paidAt || form.issueDate, locale),
    due: '',
    paidOn: formatPaperDate(form.paidAt || form.issueDate, locale),
    method: form.paymentMethod, reference: form.referenceNumber, po: '',
    lines: toLines(form.items, money, locale),
    sums: toSums(t, money, { subtotal, discountAmt, discount: Number(form.discount), discountType: form.discountType, taxes: form.taxes }),
    total: money(total), totalValue: total,
    received: money(received), receivedValue: received,
    balance: money(balance), balanceValue: balance,
    earlier: money(earlier), earlierValue: earlier,
    isPart,
    payUrl: '',
    banks: form.showBankDetails
      ? toBanks(t, [], {
          bank_name: form.fromBankName, account_name: form.fromBankAccountName,
          account_number: form.fromBankAccountNumber, sort_code: form.fromBankSortCode, iban: form.fromBankIban,
        })
      : [],
    links: [],
    notes: form.showNotes ? form.notes : '',
    footer: form.footerText,
    signature: form.signatureUrl,
    seal: form.stamp ? { text: stampLabel, colour: asText(BUILT_IN_STAMPS[form.stamp] ?? stampColour ?? '#5a5f66') } : null,
    watermark: form.showWatermark ? form.watermarkText : '',
    topBar: form.showTopBar, footerLine: form.showFooterLine, tag: form.showFlowtaliTag,
    terms: '', details: form.details ?? {}, payments: [], rentMonths: form.rentMonths ?? [],
    paidIso: (form.paidAt || form.issueDate).slice(0, 10), money, ...dates(locale),
  }
}
