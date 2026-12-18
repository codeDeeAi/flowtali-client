/**
 * Filled-in examples for the design picker and the public pages. Every
 * business, person and account here is made up.
 */
import type { IInvoice } from '@/services/invoice.service'
import type { ReceiptDocModel } from '@/components/receipt/receiptDocument'
import type { LetterDoc } from './LetterSheet.vue'
import { DESIGN_COLOUR, DESIGN_FONT_VALUE } from './designs'

type Item = [description: string, qty: number, unit: string, rate: number]
const svg = (w: number, h: number, body: string) =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w * 4}" height="${h * 4}" viewBox="0 0 ${w} ${h}">${body}</svg>`)}`

/** Simple marks for the sample businesses, drawn in the document's colour. */
const LOGO: Record<string, (c: string) => string> = {
  arch: c => svg(58, 58, `<path d="M4 54V22a25 18 0 0 1 50 0v32z" fill="${c}"/><path d="M16 54V30a13 11 0 0 1 26 0v24z" fill="#fff"/><path d="M29 54V36" stroke="${c}" stroke-width="3"/>`),
  star: c => svg(60, 60, `<path d="M30 4l8 18 18 8-18 8-8 18-8-18-18-8 18-8z" fill="${c}"/>`),
  flame: c => svg(40, 40, `<path d="M20 1c3 8 13 12 13 23a13 13 0 0 1-26 0c0-5 3-8 5-11 1 3 3 4 4 4 1-6 1-11 4-16z" fill="${c}"/>`),
  scales: c => svg(46, 46, `<path d="M23 4v36M11 41h24M7 12h32M7 12L1 27h12zM39 12l-6 15h12z" fill="none" stroke="${c}" stroke-width="2"/>`),
  drop: () => svg(56, 56, `<path d="M28 4c9 13 17 20 17 32a17 17 0 0 1-34 0c0-12 8-19 17-32z" fill="#111"/>`),
  shield: c => svg(54, 62, `<path d="M2 2h50v30c0 16-12 24-25 28C14 56 2 48 2 32z" fill="${c}"/><path d="M27 12l11 17h-6l8 12H30v9h-6v-9H14l8-12h-6z" fill="#fff"/>`),
}

interface Sample {
  logo?: string
  from: [name: string, tagline: string, address: string, email: string, phone: string]
  to: [name: string, company: string, address: string, email: string]
  number: string
  currency: string
  issued: string
  due: string
  po?: string
  items: Item[]
  tax?: [string, number]
  discount?: number
  bank?: [string, string, string]
  notes: string
  stamp?: [string, string]
}

const SAMPLES: Record<string, Sample> = {
  classic: {
    logo: 'arch', from: ['Bello Interiors Ltd', '', '14 Admiralty Crescent\nLekki, Lagos', 'accounts@bellointeriors.example', '+234 800 555 0142'],
    to: ['Mrs Folake Danjuma', '', 'Palmgrove Residences, Flat 9\nIkoyi, Lagos', ''], number: 'BI-2026-0118', currency: 'NGN', issued: '2026-12-10', due: '2026-12-24', po: 'PO-7731',
    items: [['Living room joinery\nOak wall unit with lighting, supplied and fitted', 1, '', 1250000], ['Curtains and sheers\nFour windows, lined, with tracks', 4, '', 185000], ['Wall finishing\nLimewash, two coats', 86, 'm²', 6500], ['Site supervision', 6, 'days', 45000]],
    tax: ['VAT', 7.5], bank: ['Lagoon Trust Bank', 'Bello Interiors Ltd', '0123456789'], notes: 'Thank you for trusting us with your home. Joinery is guaranteed for 12 months from the date of this invoice.',
  },
  modern: {
    logo: 'star', from: ['Northlight Studio', '', '41 Mercer Row, Suite 5\nPortland, OR 97205', 'hello@northlight.example', '(503) 555-0148'],
    to: ['Harriet Osei', 'Fernwood Clinics', '220 Alder Street\nSeattle, WA 98101', ''], number: 'NL-0207', currency: 'USD', issued: '2026-12-14', due: '2027-01-13', po: 'Clinic website',
    items: [['Discovery and site map\nTwo workshops and a written plan', 1, '', 900], ['Interface design\nNine page templates, desktop and phone', 1, '', 3200], ['Front-end build', 46, 'hrs', 85], ['Accessibility review\nWCAG 2.2 AA, with fixes', 1, '', 640]],
    discount: 5, bank: ['First Harbor Bank', 'Northlight Studio LLC', '0001234567'], notes: 'Please put NL-0207 in the payment reference.',
  },
  minimal: {
    from: ['Inès Moreau', 'Photographer, Lyon', '12 quai Saint-Vincent\n69001 Lyon', 'ines@moreauphoto.example', ''],
    to: ['Camille Laurent', '', '8 rue des Tilleuls\n69004 Lyon', ''], number: '2026-034', currency: 'EUR', issued: '2026-12-09', due: '2027-01-08',
    items: [['Wedding photography, full day', 1, '', 1850], ['Bound album, 40 pages', 1, '', 420], ['Art prints, 30 × 40 cm', 6, '', 45]],
    tax: ['VAT', 20], bank: ['Banque des Deux Rives', '', 'FR00 0000 0000 0000'], notes: 'Thank you for your trust.',
  },
  bold: {
    logo: 'flame', from: ['Ember & Oak Catering', '', '9 Kiln Yard\nBristol', 'bookings@emberoak.example', ''],
    to: ['Whitcombe Trust', '', '3 Priory Lane\nBath', ''], number: 'EO-562', currency: 'GBP', issued: '2026-12-09', due: '2027-01-08', po: 'Winter dinner',
    items: [['Three-course dinner', 96, '', 34.5], ['Canapés and welcome drinks', 96, '', 9.25], ['Serving staff', 42, 'hrs', 16], ['Glassware and linen hire', 1, '', 385]],
    tax: ['VAT', 20], bank: ['Avon Mutual Bank', 'Ember & Oak Ltd', '01234567'], notes: '',
  },
  executive: {
    logo: 'scales', from: ['Adeyemi Cole & Partners', 'Barristers and solicitors', '22 Marina Court\nLagos Island', 'chambers@adeyemicole.example', ''],
    to: ['The Company Secretary', 'Kestrel Foods Plc', '9 Wharf Road, Apapa', ''], number: 'AC/2026/311', currency: 'NGN', issued: '2026-12-15', due: '2026-12-29', po: 'KF-0042',
    items: [['Review of share purchase agreement\nA. Cole, 16 November', 4.5, 'hrs', 95000], ['Call with seller’s counsel\nRevised clauses 7 to 12, 19 November', 2, 'hrs', 95000], ['Due diligence on land titles\nN. Musa, 24 November', 6, 'hrs', 55000], ['Completion meeting and signing\nA. Adeyemi, 2 December', 3, 'hrs', 140000]],
    tax: ['VAT', 7.5], bank: ['Lagoon Trust Bank', 'Adeyemi Cole & Partners', '0456123789'], notes: 'For professional services between 16 November and 2 December 2026.', stamp: ['SEALED', '#7a1f2b'],
  },
  trade: {
    logo: 'drop', from: ['Hartley Plumbing & Heating', '', 'Leeds', 'jobs@hartleyph.example', '0113 496 0182'],
    to: ['Mr D. Whitaker', '', '27 Beech Grove\nLeeds LS6', '0113 496 0117'], number: 'No. 4471', currency: 'GBP', issued: '2026-12-11', due: '2026-12-18',
    items: [['Trace leak and isolate supply', 1.5, 'hrs', 58], ['Replace 22 mm pipe run and refit boiler valve', 3, 'hrs', 58], ['Copper pipe 22 mm, 3 m', 2, '', 21.4], ['Pressure relief valve', 1, '', 38.75], ['Fittings and sealant', 1, '', 17.2]],
    tax: ['VAT', 20], bank: ['Aire Valley Bank', 'Hartley Plumbing', '07654321'], notes: 'Found a split pipe under the bathroom floor. Water tested and running, boiler pressure 1.4 bar. Work guaranteed for 12 months.',
  },
  till: {
    from: ['Mama Titi’s Kitchen', '', '31 Allen Parade, Ikeja', '', '+234 800 555 0177'],
    to: ['', '', '', ''], number: 'RCT-08812', currency: 'NGN', issued: '2026-12-18', due: '',
    items: [['Jollof rice, large', 2, '', 3500], ['Grilled chicken', 2, '', 2800], ['Moin moin', 3, '', 900], ['Chapman', 2, '', 1500], ['Takeaway pack', 2, '', 200]],
    tax: ['VAT', 7.5], notes: 'Thank you. Come again.',
  },
}

const draw = (key: string | undefined, colour: string) => (key ? LOGO[key]?.(colour) ?? '' : '')

export function sampleInvoice(design: string, accent?: string): IInvoice {
  const s = SAMPLES[design] ?? SAMPLES.classic!
  const colour = accent ?? DESIGN_COLOUR[design] ?? '#0b3b2a'
  const subtotal = s.items.reduce((a, i) => a + i[1] * i[3], 0)
  const discountAmt = subtotal * (s.discount ?? 0) / 100
  const tax = (subtotal - discountAmt) * (s.tax?.[1] ?? 0) / 100
  return {
    id: `sample-${design}`, number: s.number, status: 'sent', issue_date: s.issued, due_date: s.due || null, payment_terms: null,
    currency: s.currency, po_number: s.po ?? null,
    from_name: s.from[0], from_tagline: s.from[1], from_address: s.from[2], from_email: s.from[3], from_phone: s.from[4], from_website: null,
    from_bank_name: s.bank?.[0] ?? null, from_bank_account_name: s.bank?.[1] ?? null, from_bank_account_number: s.bank?.[2] ?? null,
    from_bank_sort_code: null, from_bank_iban: null, bank_accounts: [],
    pay_url: 'https://flowtali.com/pay/sample', logo_url: draw(s.logo, colour) || null, payment_links: [],
    to_name: s.to[0], to_company: s.to[1], to_address: s.to[2], to_email: s.to[3], to_phone: null,
    items: s.items.map(([description, qty, unit, rate]) => ({ description, qty, unit, rate })),
    taxes: s.tax ? [{ label: s.tax[0], rate: s.tax[1], type: 'percent' }] : [],
    discount_type: 'percent', discount: s.discount ?? 0,
    theme: design, accent_color: colour, font_family: null, signature_url: null, stamp_url: null,
    stamp: s.stamp?.[0] ?? null, stamp_color: s.stamp?.[1] ?? null, stamp_custom_text: null,
    show_watermark: false, watermark_text: null, show_top_bar: false, show_logo: true, show_footer_line: false,
    show_notes: true, show_bank_details: true, show_flowtali_tag: false, notes: s.notes, footer_text: null,
    uses: 0, last_used_at: null, totals: { subtotal, discount_amt: discountAmt, taxes_total: tax, total: subtotal - discountAmt + tax },
    created_at: '', updated_at: '',
  }
}

const PAID_WITH: Record<string, [string, string]> = {
  modern: ['Visa card ending 4417', 'FT-7Q2M-90XK'], till: ['Card', '208 114'], book: ['Bank transfer', 'BI-2026-0118'],
}

export function sampleReceipt(design: string, accent?: string): ReceiptDocModel {
  const inv = sampleInvoice(design === 'book' ? 'classic' : design, accent ?? DESIGN_COLOUR[design])
  const part = design === 'executive' || design === 'book'
  const amount = design === 'book' ? 450000 : 600000
  const [method, reference] = PAID_WITH[design] ?? ['Bank transfer', '']
  return {
    number: design === 'till' ? inv.number : design === 'book' ? '00418' : `R-${inv.number.replace(/\D+/g, '').slice(-4)}`,
    issueDate: '2026-12-18', paidAt: '2026-12-18', paymentMethod: method, referenceNumber: reference, currency: inv.currency,
    fromName: inv.from_name ?? '', fromTagline: inv.from_tagline ?? '', fromEmail: inv.from_email ?? '', fromPhone: inv.from_phone ?? '',
    fromWebsite: '', fromAddress: inv.from_address ?? '', fromBankName: '', fromBankAccountName: '', fromBankAccountNumber: '', fromBankSortCode: '', fromBankIban: '',
    logoUrl: inv.logo_url ?? '', toName: inv.to_name ?? '', toCompany: inv.to_company ?? '', toEmail: '', toPhone: '', toAddress: inv.to_address ?? '',
    items: (design === 'book' ? inv.items.slice(0, 1) : inv.items).map((i, id) => ({ ...i, id })),
    taxes: design === 'book' ? [] : inv.taxes.map((x, id) => ({ id, label: x.label, rate: x.rate, type: 'percent' as const })),
    discountType: 'percent', discount: inv.discount, theme: design, accentColor: inv.accent_color, fontFamily: DESIGN_FONT_VALUE,
    signatureUrl: '', stamp: design === 'till' ? '' : part ? 'PARTIALLY PAID' : 'PAID', balanceDue: 0, amountPaid: part ? amount : null,
    showWatermark: false, watermarkText: '', showTopBar: false, showLogo: true, showFooterLine: false, showNotes: design === 'till',
    showBankDetails: false, showFlowtaliTag: false, notes: inv.notes ?? '', footerText: '',
  }
}

const LETTERS: Record<string, Partial<LetterDoc>> = {
  legal: {
    company: 'Adeyemi Cole & Partners', tagline: 'Barristers and solicitors', address: '22 Marina Court, Lagos Island', email: 'chambers@adeyemicole.example', phone: '+234 800 555 0120', ref_number: 'KF-0042', date: '2026-12-15',
    salutation: 'Dear Mrs Eze,', subject: 'Completion of the purchase of Delta Cold Stores Ltd',
    body: 'We write to confirm that the purchase of the entire share capital of Delta Cold Stores Ltd was completed on 2 December 2026. The signed agreement and the share transfer forms are enclosed.\n\nThree matters remain open after completion. The change of directors must be filed at the companies registry by 16 December. The landlord’s consent for the Apapa warehouse has been requested, and we expect a reply within ten working days. The final payment to the sellers falls due on 2 March 2027.\n\nWe recommend that the board notes these dates at its next meeting. We will file the change of directors for you and send the stamped copies once they are returned.',
    closing: 'Yours sincerely,', signer_name: 'Ada Cole', signer_title: 'Partner', stamp: 'SEALED', stamp_color: '#7a1f2b', footer_left: 'Partners: Ayo Adeyemi, Ada Cole, Nuhu Musa', show_footer: true,
  },
  proposal: {
    company: 'Northlight Studio', address: '41 Mercer Row, Portland, OR 97205', email: 'hello@northlight.example', date: '2026-11-03', subject: 'A booking site for Fernwood Clinics', salutation: 'Dear Harriet,',
    body: 'Patients call Fernwood to book because the current site does not show free times. We propose a new site where a patient can choose a clinic, see open appointments and book in under two minutes, on any phone.\n\nWe would start with two workshops with your reception teams, since they know where bookings go wrong. From there we design nine page templates, build them and test them with six patients before launch.\n\nThe work takes six weeks and costs $8,217.50, paid in two parts.',
    closing: 'Kind regards,', signer_name: 'Maya Lindqvist', signer_title: 'Northlight Studio', show_bottom_bar: true,
  },
  school: {
    company: 'Cedar Hill School', address: '6 Cedar Hill Road, Ibadan', email: 'office@cedarhill.example', phone: '+234 800 555 0166', date: '2026-12-10', salutation: 'Dear parents and guardians,', subject: 'Second term starts on Monday 11 January 2027',
    body: 'Thank you for a full and happy first term. Reports went home with every child on Wednesday. If you have not seen one, please ask your child’s form teacher.\n\nSchool reopens for lessons at 7:45 on Monday 11 January. Boarders may return from 2 in the afternoon on Sunday 10 January. The new library opens that week, and we would be glad of gifts of books in good condition.\n\nWe wish you a restful holiday.',
    closing: 'With kind regards,', signer_name: 'Dr Simi Adebayo', signer_title: 'Principal', footer_left: 'Learn with care', footer_right: 'cedarhill.example', show_footer: true,
  },
}
const LETTER_AS: Record<string, string> = { classic: 'legal', modern: 'proposal', minimal: 'proposal', bold: 'proposal', executive: 'legal' }
const LETTER_LOGO: Record<string, string> = { legal: 'scales', proposal: 'star', school: 'shield' }

export function sampleLetter(design: string, accent?: string): LetterDoc {
  const key = LETTERS[design] ? design : LETTER_AS[design] ?? 'legal'
  const colour = accent ?? DESIGN_COLOUR[design] ?? '#0b3b2a'
  return {
    company: '', tagline: '', email: '', phone: '', website: '', address: '', reg_number: '', vat_number: '',
    logo_url: draw(LETTER_LOGO[key], colour), signature_url: '', subject: '', salutation: '', body: '', closing: '', signer_name: '', signer_title: '',
    footer_left: '', footer_center: '', footer_right: '', date: null, ref_number: '', show_date: true, show_ref: true,
    font_family: null, header_layout: 'left', watermark: '', show_watermark: false, watermark_color: '#000000', stamp: null, stamp_color: null,
    show_top_bar: false, show_bottom_bar: false, show_logo: true, show_divider: true, show_footer: false, show_line_numbers: false,
    paper_size: 'A4', orientation: 'portrait',
    ...LETTERS[key], theme: design, accent_color: colour,
  }
}
