/**
 * Filled-in examples for the design picker and the public pages. Every
 * business, person and account here is made up.
 */
import type { IInvoice, IInvoiceItem } from '@/services/invoice.service'
import type { ReceiptDocModel } from '@/components/receipt/receiptDocument'
import type { LetterDoc } from './LetterSheet.vue'
import { DESIGN_COLOUR, DESIGN_FONT_VALUE } from './designs'

type Item = [description: string, qty: number, unit: string, rate: number, picture?: string, more?: Partial<IInvoiceItem>]
const svg = (w: number, h: number, body: string) =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w * 4}" height="${h * 4}" viewBox="0 0 ${w} ${h}">${body}</svg>`)}`

/** Simple marks for the sample businesses, drawn in the document's colour. */
const LOGO: Record<string, (c: string) => string> = {
  arch: c => svg(58, 58, `<path d="M4 54V22a25 18 0 0 1 50 0v32z" fill="${c}"/><path d="M16 54V30a13 11 0 0 1 26 0v24z" fill="#fff"/><path d="M29 54V36" stroke="${c}" stroke-width="3"/>`),
  star: c => svg(60, 60, `<path d="M30 4l8 18 18 8-18 8-8 18-8-18-18-8 18-8z" fill="${c}"/>`),
  flame: c => svg(40, 40, `<path d="M20 1c3 8 13 12 13 23a13 13 0 0 1-26 0c0-5 3-8 5-11 1 3 3 4 4 4 1-6 1-11 4-16z" fill="${c}"/>`),
  scales: c => svg(46, 46, `<path d="M23 4v36M11 41h24M7 12h32M7 12L1 27h12zM39 12l-6 15h12z" fill="none" stroke="${c}" stroke-width="2"/>`),
  drop: () => svg(56, 56, `<path d="M28 4c9 13 17 20 17 32a17 17 0 0 1-34 0c0-12 8-19 17-32z" fill="#111"/>`),
  bowl: c => svg(46, 46, `<circle cx="23" cy="23" r="23" fill="${c}"/><path d="M12 20h22c0 9-4 15-11 15s-11-6-11-15z" fill="#fff"/>`),
  play: c => svg(30, 30, `<path d="M2 2h26v26H2zM11 8l11 7-11 7z" fill="${c}" fill-rule="evenodd"/>`),
  heart: c => svg(36, 36, `<path d="M18 33C6 24 1 18 1 11a8 8 0 0 1 17-3 8 8 0 0 1 17 3c0 7-5 13-17 22z" fill="${c}"/>`),
  temple: c => svg(40, 36, `<path d="M2 34h36M6 34V14h28v20M2 14L20 2l18 12zM14 34V20M20 34V20M26 34V20" fill="none" stroke="${c}" stroke-width="2.5"/>`),
  grapes: c => svg(66, 58, `<g fill="${c}">${[[21, 18], [33, 18], [45, 18], [27, 28], [39, 28], [33, 38]].map(([x, y]) => `<circle cx="${x}" cy="${y! + 10}" r="6.5"/>`).join('')}<path d="M33 20C33 8 42 2 54 3c-1 10-9 16-21 17z"/></g>`),
  loaf: c => svg(48, 48, `<path d="M4 40V20C4 11 12 6 24 6s20 5 20 14v20z" fill="${c}"/><path d="M15 18l6 10M24 16l6 10M33 18l4 7" stroke="#fff" stroke-width="3" stroke-linecap="round"/>`),
  gables: c => svg(44, 44, `<path d="M0 44V16L22 0v44zM26 44V22h18v22z" fill="${c}"/>`),
  lodge: c => svg(64, 40, `<path d="M2 38h60M8 38V18L32 4l24 14v20M26 38V26h12v12" fill="none" stroke="${c}" stroke-width="2.5"/>`),
  seed: c => svg(44, 44, `<path d="M22 2c14 8 18 18 18 24a18 16 0 0 1-36 0C4 20 8 10 22 2z" fill="${c}"/><path d="M22 14v24" stroke="#fff" stroke-width="2.5"/>`),
  home: c => svg(44, 44, `<path d="M22 2l20 17v23H2V19z" fill="${c}"/><path d="M17 42V27h10v15z" fill="#fff"/>`),
  moon: c => svg(26, 26, `<path d="M13 0a13 13 0 1 0 13 13A10 10 0 0 1 13 0z" fill="${c}"/>`),
  ring: c => svg(50, 50, `<path d="M0 0h50v50H0zM25 9a16 16 0 1 0 0 32 16 16 0 0 0 0-32z" fill="${c}" fill-rule="evenodd"/>`),
  tree: c => svg(50, 56, `<path d="M25 0c14 8 21 18 21 27a21 19 0 0 1-18 19v10h-6V46A21 19 0 0 1 4 27C4 18 11 8 25 0z" fill="${c}"/>`),
  tiles: c => svg(62, 62, `<path d="M0 0h29v29H0zM33 33h29v29H33zM33 0h29v29zM0 33l29 29H0z" fill="${c}"/>`),
  shield: c => svg(54, 62, `<path d="M2 2h50v30c0 16-12 24-25 28C14 56 2 48 2 32z" fill="${c}"/><path d="M27 12l11 17h-6l8 12H30v9h-6v-9H14l8-12h-6z" fill="#fff"/>`),
}

/** Products for the catalogue sample, drawn so no photo has to be fetched. */
const PRODUCT: Record<string, (c: string) => string> = {
  mug: c => `<path d="M30 34h44v40a10 10 0 0 1-10 10H40a10 10 0 0 1-10-10z"/><path d="M74 42h8a11 11 0 0 1 0 24h-8" fill="none" stroke="${c}" stroke-width="6"/>`,
  bowl: () => '<path d="M16 42h78c0 24-16 38-39 38S16 66 16 42z"/><path d="M42 80h26v6H42z"/>',
  vase: () => '<path d="M46 14h18v18c0 8 18 14 18 34 0 14-10 22-27 22S28 80 28 66c0-20 18-26 18-34z"/>',
  plate: () => '<circle cx="55" cy="52" r="38"/><circle cx="55" cy="52" r="24" fill="none" stroke="#fff" stroke-width="2.5"/>',
  teapot: () => '<path d="M26 44h50v22a18 18 0 0 1-18 18H44a18 18 0 0 1-18-18z"/><path d="M76 50l18-10-8 24-10 4z"/><path d="M34 34h34v6H34zM47 26h8v8h-8z"/>',
}
const product = (key: string, c: string) => svg(160, 110, `<g transform="translate(25 6)" fill="${c}">${PRODUCT[key]!(c)}</g>`)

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
  details?: Record<string, string>
  payments?: { date: string; number: string; amount: number }[]
  /** Charges added as plain sums, such as freight. */
  flat?: [string, number][]
  terms?: string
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
  catalogue: {
    logo: 'bowl', from: ['Kiln & Field', '', 'Unit 4, Old Dairy Yard\nStroud', 'orders@kilnandfield.example', ''],
    to: ['Priya Raman', '', '28 Canal Street\nBristol', ''], number: 'KF-8841', currency: 'GBP', issued: '2026-12-15', due: '2026-12-31',
    items: [['Speckled mug', 6, '', 18, 'mug'], ['Serving bowl, large', 2, '', 46, 'bowl'], ['Bottle vase', 1, '', 64, 'vase'], ['Dinner plate', 8, '', 24, 'plate'], ['Two-cup teapot', 1, '', 72, 'teapot']],
    tax: ['VAT', 20], bank: ['Severn Union Bank', 'Kiln & Field Ltd', '01234567'], notes: 'Packed by hand in recycled paper. If anything arrives broken, send a photo within 14 days and we will replace it.',
  },
  headline: {
    logo: 'play', from: ['Halfmoon Pictures', '', '3 passage des Tanneurs\nLyon', 'studio@halfmoon.example', ''],
    to: ['Inga Sørby', 'Nordlys Outdoor', '', ''], number: '148', currency: 'EUR', issued: '2026-12-18', due: '2027-01-15', po: 'Winter Coast film',
    items: [['Direction and two filming days\nCoast and studio, 1 and 2 December', 1, '', 6400], ['Editing and colour\nTwo versions, 60 and 15 seconds', 1, '', 2900], ['Music licence\nOnline use for two years', 1, '', 1100]],
    tax: ['VAT', 20], bank: ['Banque du Rivage', '', 'FR00 0000 0000 0000'], notes: '',
  },
  thanks: {
    logo: 'heart', from: ['Harbour Community Kitchen', '', '2 Net Loft Lane\nWhitby', 'hello@harbourkitchen.example', ''],
    to: ['Samuel', '', '', ''], number: 'HCK-0926', currency: 'GBP', issued: '2026-12-14', due: '',
    items: [['Hot meals for the winter', 1, '', 250]], notes: 'Keep this receipt for your tax records. You received nothing in return for this gift.',
  },
  certificate: {
    logo: 'temple', from: ['Penrose & Achebe, Property Lawyers', '', '', '', ''],
    to: ['Grace and Tobias Lindqvist', '', '', ''], number: 'PA-2026-0733', currency: 'GBP', issued: '2026-12-11', due: '',
    items: [['the purchase of 14 Orchard Terrace, Falmouth', 1, '', 286400]], notes: '',
  },
  statement: {
    logo: 'loaf', from: ['Tiller & Daughters Bakery', '', '7 Millers Row\nWhitby', 'ledger@tillerbakery.example', ''],
    to: ['Orla Brennan', 'The Quay Café', '2 Harbour Steps\nWhitby', ''], number: '2317', currency: 'GBP', issued: '2026-12-18', due: '2026-12-31',
    items: [['Bread and rolls, week 49', 1, '', 318.4, undefined, { date: '2026-12-03' }], ['Birthday cake, two tiers', 1, '', 86, undefined, { date: '2026-12-08' }], ['Bread and rolls, week 50', 1, '', 296.15, undefined, { date: '2026-12-10' }], ['Bread, rolls and mince pies', 1, '', 341.2, undefined, { date: '2026-12-17' }]],
    payments: [{ date: '2026-12-11', number: 'R-118', amount: 300 }], details: { account: 'QUAY-04', period_from: '2026-12-01', period_to: '2026-12-18' },
    bank: ['North Shore Bank', 'Tiller & Daughters', '12345678'], notes: '',
  },
  stages: {
    logo: 'gables', from: ['Lindenau Architects', '', '40 Orchard Street\nBristol', 'office@lindenau.example', ''],
    to: ['The Petersen family', '', '18 River Street\nBristol', ''], number: '2026-037', currency: 'GBP', issued: '2026-12-18', due: '2027-01-17',
    items: [['Brief and site survey', 1, '', 0, undefined, { stage_total: 960, stage_before: 960 }], ['Sketch design and first costs', 1, '', 0, undefined, { stage_total: 3360, stage_before: 3360 }], ['Design drawings and costs', 1, '', 3600, undefined, { stage_total: 7200, stage_before: 3600 }], ['Planning application', 1, '', 1440, undefined, { stage_total: 1440, stage_before: 0 }], ['Building drawings', 1, '', 4800, undefined, { stage_total: 12000, stage_before: 0 }]],
    tax: ['VAT', 20], details: { bill_title: 'Third part invoice', job: 'Extension of the house at 18 River Street' }, bank: ['Severn Union Bank', 'Lindenau Architects', '00000000'], notes: '',
  },
  folio: {
    logo: 'lodge', from: ['Saltmarsh House', '', 'Quay Lane, Wellsham, Norfolk', 'stay@saltmarsh.example', ''],
    to: ['Mr and Mrs S. Whitcombe', '', '17 Orchard Rise\nNorwich', ''], number: '3062', currency: 'GBP', issued: '2026-12-14', due: '',
    items: [['Garden room, two guests', 1, '', 145, undefined, { date: '2026-12-11' }], ['Dinner for two', 1, '', 62.5, undefined, { date: '2026-12-11' }], ['Garden room, two guests', 1, '', 145, undefined, { date: '2026-12-12' }], ['Boat trip to the seal banks', 1, '', 48, undefined, { date: '2026-12-12' }], ['Garden room, two guests', 1, '', 145, undefined, { date: '2026-12-13' }], ['Sunday lunch for two', 1, '', 54, undefined, { date: '2026-12-13' }], ['Laundry', 1, '', 12.5, undefined, { date: '2026-12-13' }]],
    payments: [{ date: '2026-11-02', number: 'R-2980', amount: 145 }], details: { arrived: '2026-12-11', left: '2026-12-14', room: 'Garden room, first floor' },
    bank: ['Fenland Mutual Bank', 'Saltmarsh House Ltd', '12345678'], notes: 'Prices include VAT. Thank you for staying with us, and safe travels home.',
  },
  export: {
    logo: 'seed', from: ['Oduwa Shea Cooperative Ltd', '', 'Plot 12, Ring Road\nBenin City, Nigeria', 'export@oduwa.example', ''],
    to: ['Purchasing', 'Van der Meij Ingredients B.V.', 'Waalkade 00\nRotterdam, Netherlands', ''], number: 'OSC-EX-0091', currency: 'USD', issued: '2026-12-18', due: '', po: 'VDM-5520', terms: '30 days from loading',
    items: [['Shea butter, unrefined\nIn lined cartons', 240, '', 62.5, undefined, { hs_code: '1515.90', marks: '1 to 240', weight: 6000 }], ['Cocoa butter, pressed\nIn lined cartons', 80, '', 171, undefined, { hs_code: '1804.00', marks: '241 to 320', weight: 2000 }]],
    flat: [['Freight', 1850], ['Insurance', 143.4]],
    details: { origin: 'Nigeria', destination: 'Netherlands', delivery_terms: 'CIF Rotterdam', loaded_at: 'Port of Lagos', unloaded_at: 'Rotterdam', carried_by: 'Sea freight, one 20 ft container', permit: 'NX-000000', gross_weight: '8,480 kg' },
    bank: ['Edo Commerce Bank', 'Oduwa Shea Cooperative', '0000 000 000'], notes: '',
  },
  rent: {
    logo: 'home', from: ['Ashgrove Lettings', '', '', 'rent@ashgrove.example', ''],
    to: ['Daniel Okafor', '', '', ''], number: '10', currency: 'GBP', issued: '2026-12-01', due: '',
    items: [['Rent', 1, '', 1150]], details: { rent_home: 'Flat 3, 41 Ashgrove Road', rent_month: '2026-12', card_from: '2026-03' }, notes: '',
  },
  ticket: {
    logo: 'moon', from: ['Tarn Hill Observatory', '', '', '', ''],
    to: ['', '', '', ''], number: 'TH-5127', currency: 'GBP', issued: '2026-12-16', due: '',
    items: [['Adult', 2, '', 14], ['Child', 1, '', 8.5]], details: { event: 'Winter stars, guided night', event_date: '2026-12-19', event_time: '19:30', event_place: 'East dome' }, notes: '',
  },
  tag: {
    from: ['Cobble & Last', 'Shoe repairs', '9 Tanner Street, Leeds', '', '0113 555 0134'],
    to: ['', '', '', ''], number: '4471', currency: 'GBP', issued: '2026-12-18', due: '',
    items: [['Brown boots, resole', 1, '', 48], ['New heels', 1, '', 14], ['Clean and polish', 1, '', 6]], details: { ready_date: '2026-12-22' }, notes: '',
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
  const tax = (subtotal - discountAmt) * (s.tax?.[1] ?? 0) / 100 + (s.flat ?? []).reduce((a, f) => a + f[1], 0)
  return {
    id: `sample-${design}`, number: s.number, status: 'sent', issue_date: s.issued, due_date: s.due || null, payment_terms: s.terms ?? null,
    currency: s.currency, po_number: s.po ?? null,
    from_name: s.from[0], from_tagline: s.from[1], from_address: s.from[2], from_email: s.from[3], from_phone: s.from[4], from_website: null,
    from_bank_name: s.bank?.[0] ?? null, from_bank_account_name: s.bank?.[1] ?? null, from_bank_account_number: s.bank?.[2] ?? null,
    from_bank_sort_code: null, from_bank_iban: null, bank_accounts: [],
    pay_url: 'https://flowtali.com/pay/sample', logo_url: draw(s.logo, colour) || null, payment_links: [],
    to_name: s.to[0], to_company: s.to[1], to_address: s.to[2], to_email: s.to[3], to_phone: null,
    items: s.items.map(([description, qty, unit, rate, picture, more]) => ({ description, qty, unit, rate, image_url: picture ? product(picture, colour) : null, ...more })),
    taxes: [...(s.tax ? [{ label: s.tax[0], rate: s.tax[1], type: 'percent' as const }] : []), ...(s.flat ?? []).map(([label, rate]) => ({ label, rate, type: 'flat' as const }))],
    details: s.details ?? {}, payments: s.payments ?? [],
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
  modern: ['Visa card ending 4417', 'FT-7Q2M-90XK'], thanks: ['Card', ''], ticket: ['Card', ''], tag: ['Cash', ''], till: ['Card', '208 114'], book: ['Bank transfer', 'BI-2026-0118'],
}
const GIVEN: Record<string, string> = { thanks: '2026-12-14', certificate: '2026-12-11', rent: '2026-12-01', ticket: '2026-12-16' }
const OWN_NUMBER = ['till', 'thanks', 'certificate', 'rent', 'ticket', 'tag']

export function sampleReceipt(design: string, accent?: string): ReceiptDocModel {
  const inv = sampleInvoice(design === 'book' ? 'classic' : design, accent ?? DESIGN_COLOUR[design])
  const part = design === 'executive' || design === 'book' || design === 'tag'
  const amount = design === 'book' ? 450000 : design === 'tag' ? 30 : 600000
  const [method, reference] = PAID_WITH[design] ?? ['Bank transfer', '']
  return {
    number: OWN_NUMBER.includes(design) ? inv.number : design === 'book' ? '00418' : `R-${inv.number.replace(/\D+/g, '').slice(-4)}`,
    issueDate: inv.issue_date ?? '2026-12-18', paidAt: design in GIVEN ? GIVEN[design]! : '2026-12-18', paymentMethod: method, referenceNumber: reference, currency: inv.currency,
    fromName: inv.from_name ?? '', fromTagline: inv.from_tagline ?? '', fromEmail: inv.from_email ?? '', fromPhone: inv.from_phone ?? '',
    fromWebsite: '', fromAddress: inv.from_address ?? '', fromBankName: '', fromBankAccountName: '', fromBankAccountNumber: '', fromBankSortCode: '', fromBankIban: '',
    logoUrl: inv.logo_url ?? '', toName: inv.to_name ?? '', toCompany: inv.to_company ?? '', toEmail: '', toPhone: '', toAddress: inv.to_address ?? '',
    items: (design === 'book' ? inv.items.slice(0, 1) : inv.items).map((i, id) => ({ ...i, id })),
    taxes: design === 'book' ? [] : inv.taxes.map((x, id) => ({ id, label: x.label, rate: x.rate, type: 'percent' as const })),
    details: inv.details ?? {},
    rentMonths: design === 'rent' ? [2, 1, 1, 1, 1, 3, 1, 1, 2].map((d, i) => ({ month: `2026-${String(i + 3).padStart(2, '0')}`, amount: 1150, currency: 'GBP', paid_at: `2026-${String(i + 3).padStart(2, '0')}-0${d}` })) : [],
    discountType: 'percent', discount: inv.discount, theme: design, accentColor: inv.accent_color, fontFamily: DESIGN_FONT_VALUE,
    signatureUrl: '', stamp: ['till', 'thanks', 'rent', 'ticket', 'tag'].includes(design) ? '' : part ? 'PARTIALLY PAID' : 'PAID', balanceDue: 0, amountPaid: part ? amount : null,
    showWatermark: false, watermarkText: '', showTopBar: false, showLogo: true, showFooterLine: false, showNotes: design === 'till' || design === 'thanks',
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
  monogram: {
    company: 'Miriam Kessler', tagline: 'Advice on pensions and trusts', address: '8 Chapel Court, Edinburgh', email: 'miriam@kessler.example', phone: '0131 555 0172', date: '2026-12-17', ref_number: 'FM-12',
    salutation: 'Dear trustees,', subject: 'Three decisions for your January meeting', show_logo: false,
    body: 'I have read the valuation and the actuary’s letter of 4 December. The scheme is in good order. Three matters need a vote before the end of March.\n\nFirst, the employer’s contribution. I advise keeping it at 14 per cent for one more year. Second, the investment rules, which still name a fund that closed in June. Third, the two trustee places that fall vacant on 31 March.\n\nA draft wording for each decision is enclosed. I will come to the meeting on 21 January and can speak to them in any order you like.',
    closing: 'Yours faithfully,', signer_name: 'Miriam Kessler', footer_left: 'Registered in Scotland, SC000000', show_footer: true,
  },
  centred: {
    company: 'Quinta da Serra Alta', tagline: 'Wine from the upper valley since 1931', address: 'Estrada da Serra, Vila Real, Portugal', email: 'casa@serraalta.example', phone: '+351 259 555 018', date: '2026-12-12',
    salutation: 'Dear Monsieur Laurent,', subject: '',
    body: 'The 2024 red has rested in the cellar for fourteen months and is ready to leave it. We have set aside forty cases for you, as we did last year, and will hold them until the end of January.\n\nIt was a dry summer and the berries were small, so there is less wine than we hoped for, though we are proud of it. A sample travels with this letter. Open it an hour before you drink it.\n\nIf you would like the whole forty, a short note is enough, and your invoice will follow with the wine.',
    closing: 'With our best regards,', signer_name: 'Inês Valadares', signer_title: '',
  },
  spine: {
    company: 'Galerie Osei Marchetti', address: 'Herengracht 000\n1016 AA Amsterdam', email: 'hello@oseimarchetti.example', phone: '+31 20 555 0119', date: '2026-12-16', salutation: 'Dear Leila,', subject: 'Your six paintings for the spring show',
    details: { recipient: 'Ms Leila Haddad\n11 Canal Walk, Amsterdam' },
    body: 'Thank you for the afternoon in your studio. We would like to show all six of the river paintings in the front room, from 4 March to 18 April 2027.\n\nWe will collect the work on 22 February and insure it from your door until it is back with you. The frames stay as they are. Please send us the sizes and your prices by 15 January, so that we can finish the catalogue in time.\n\nThe gallery keeps 40 per cent of each sale and pays you within 30 days. The agreement is enclosed, with two copies to sign.',
    closing: 'With warm wishes,', signer_name: 'Abena Osei', signer_title: 'Director',
  },
  ground: {
    company: 'Rhys & Hollis', tagline: 'Trees, walls and gardens', address: 'Old Sawmill, Carreg Lane, Llandeilo', email: 'office@rhyshollis.example', phone: '01558 555 016', date: '2026-12-14', salutation: 'Dear Mr Pritchard,', subject: 'Replanting the north avenue',
    details: { recipient: 'Mr Owen Pritchard\nEstates Office, Bryn Park\nLlandeilo' },
    body: 'We walked the avenue on Thursday and counted 46 limes. Nine are dead and five more lean over the drive. We suggest taking down those fourteen in January, before the birds nest.\n\nNew trees can go in from the first week of February, while the ground is soft and the roots are asleep. We would plant limes again, three metres tall, staked and fenced against the deer.\n\nThe work takes two teams eight days. Our price and a drawing of the new avenue are enclosed.',
    closing: 'Yours sincerely,', signer_name: 'Megan Rhys', signer_title: 'Head of planting',
  },
  window: {
    company: 'Brandt Building Services', tagline: 'Heating, ventilation, electrics', address: 'Werkstr. 00\n44137 Dortmund', email: 'post@brandt.example', phone: '0231 555 0140', website: 'brandt.example', date: '2026-12-18', ref_number: 'BG-2026-411', reg_number: 'HRB 00000',
    details: { recipient: 'Phoenixsee Housing eG\nKatharina Oberndörfer\nSeeuferpromenade 00\n44263 Dortmund', your_message: '2026-12-09', contact_person: 'Jonas Brandt' },
    subject: 'Service contract for the heating at Seeuferpromenade 2 to 18', salutation: 'Dear Ms Oberndörfer,',
    body: 'Thank you for the friendly talk on 9 December. We are glad to take on the yearly service of the nine heating systems in your buildings from 1 February 2027.\n\nThe service covers cleaning the burners, testing every safety device and measuring the exhaust. You receive a separate report for each building. If something fails, our duty team also answers at weekends and on holidays.\n\nPlease send us one signed copy of the enclosed contract by 15 January.',
    closing: 'Kind regards,', signer_name: 'Jonas Brandt', signer_title: 'Managing director', show_footer: true, footer_left: 'Ruhrtal Volksbank', footer_center: 'DE00 0000 0000 0000 0000 00',
  },
}
const LETTER_AS: Record<string, string> = { classic: 'legal', modern: 'proposal', minimal: 'proposal', bold: 'proposal', executive: 'legal' }
const LETTER_LOGO: Record<string, string> = { legal: 'scales', proposal: 'star', school: 'shield', centred: 'grapes', spine: 'ring', ground: 'tree', window: 'tiles' }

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
