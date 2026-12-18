import type { PaperDoc } from '../model'

/** Charges and recorded payments in date order, with the balance after each. */
export function ledger(doc: PaperDoc, paymentTitle: string) {
  const entries = [
    ...doc.lines.map(l => ({ date: l.date, title: l.title, detail: [l.detail, l.qty === '1' ? '' : `${l.qty} × ${l.rate}`].filter(Boolean).join('\n'), value: l.value })),
    ...doc.payments.map(p => ({ date: p.date ?? '', title: paymentTitle, detail: '', value: -p.amount })),
  ].map((e, i) => ({ ...e, i }))
  // Undated charges come last, in the order they were typed.
  entries.sort((a, b) => (a.date || '9999').localeCompare(b.date || '9999') || a.i - b.i)
  let balance = 0
  const rows = entries.map(e => {
    balance += e.value
    return {
      date: e.date, title: e.title, detail: e.detail,
      charge: e.value < 0 ? '' : doc.money(e.value), paid: e.value < 0 ? doc.money(-e.value) : '', balance: doc.money(balance),
    }
  })
  const paidValue = doc.payments.reduce((s, p) => s + p.amount, 0)
  return { rows, paidValue, paid: doc.money(-paidValue), owed: doc.money(Math.max(0, doc.totalValue - paidValue)) }
}
