/// <reference types="cypress" />
// The API is answered here, so no gateway is ever contacted.

const summary = (over = {}, rest = {}) => ({
  invoice: {
    number: 'INV-0042', from_name: 'Studio Ada', logo_url: null, to_name: 'Folake', to_company: null, to_email: 'folake@example.test', issue_date: '2026-12-01', due_date: '2027-01-10',
    currency: 'GBP', total: 1000, amount_paid: 300, balance_due: 700, status: 'sent', paid_at: null, accent_color: null, items: [{ description: 'Website', amount: 1000 }], adjustment: 0, ...over,
  },
  payable: true, reason: null, provider: 'bachs', charge: { amount: 700, currency: 'GBP', fx_rate: null, converted: false }, ...rest,
})

describe('paying the rest of an invoice', () => {
  for (const [w, h] of [[1280, 800], [390, 844]] as const) {
    it(`asks for the balance at ${w}px`, () => {
      cy.viewport(w, h)
      cy.intercept('GET', '**/api/v1/pay/*', { body: { data: summary() } })
      cy.visit('/pay/sample')
      cy.contains('h1', '£700.00', { timeout: 10000 })
      cy.get('[data-test=part-paid]').should('contain', '£300.00 of £1,000.00 already paid')
      cy.contains('button', 'Pay £700.00')
      cy.screenshot(`pay-balance-${w}`, { capture: 'fullPage' })
    })
  }

  it('closes once nothing is owed', () => {
    cy.intercept('GET', '**/api/v1/pay/*', { body: { data: summary({ status: 'paid', amount_paid: 1000, balance_due: 0 }, { payable: false, reason: 'paid', charge: null }) } })
    cy.visit('/pay/sample')
    cy.contains('h1', '£1,000.00', { timeout: 10000 })
    cy.get('[data-test=part-paid]').should('not.exist')
    cy.contains('button', 'Pay').should('not.exist')
  })
})

describe('part-paid invoice designs', () => {
  const API = 'http://localhost:8340/api/v1'
  for (const theme of ['statement', 'folio']) {
    it(`${theme} keeps its pay code after a part payment`, () => {
      cy.viewport(1280, 2000)
      cy.request('POST', `${API}/auth/login`, { email: 'ada@example.test', password: 'Password123!' }).then(({ body }) => {
        const org = `${API}/orgs/${body.data.organizations[0].id}`
        const headers = { Authorization: `Bearer ${body.data.token}`, Accept: 'application/json' }
        cy.request({ method: 'POST', url: `${org}/invoices`, headers, body: {
          status: 'sent', theme, currency: 'GBP', from_name: 'Studio Ada', to_name: 'Folake', issue_date: '2026-12-01', items: [{ description: 'Website', qty: 1, rate: 1000 }],
        } }).then(({ body: saved }) => {
          const id = saved.data.id
          cy.request({ method: 'POST', url: `${org}/receipts/from-invoice/${id}`, headers, body: { amount: 300 } })
          cy.session('ada', () => {
            cy.visit('/signin')
            cy.get('input[type="email"]').type('ada@example.test')
            cy.get('input[type="password"]').type('Password123!{enter}', { log: false })
            cy.url({ timeout: 20000 }).should('include', '/app')
            cy.contains('button', 'Skip for now', { timeout: 10000 }).click()
          })
          // A real payout account can't be made here, so only the link itself is added.
          cy.intercept('GET', `${org}/invoices/${id}`, (req) => { delete req.headers['if-none-match']; req.continue((res) => { res.body.data.pay_url = 'http://localhost:5173/pay/sample' }) })
          cy.visit(`/app/invoices/${id}`)
          cy.get(`main .sheet-${theme}`, { timeout: 15000 }).should('contain', '£700.00').find('a[href$="/pay/sample"] svg').should('exist')
          cy.get(`main .sheet-${theme}`).invoke('text').should('match', /Website[\s\S]*Payment received/)
          cy.wait(500)
          cy.get(`main .sheet-${theme}`).screenshot(`part-paid-${theme}`)
        })
      })
    })
  }
})
