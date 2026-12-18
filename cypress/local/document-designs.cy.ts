// Local harness only — designs with their own fields: fill them in the editor, save, reopen.
const API = 'http://localhost:8340/api/v1'

const PIXEL = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=='
const items = [{ description: 'First line', qty: 2, unit: 'pcs', rate: 250 }, { description: 'Second line', qty: 1, unit: 'pcs', rate: 100 }]
const invoice = { status: 'sent', to_name: 'Jane Doe', to_company: 'Acme Ltd', to_email: 'jane@acme.test', items, taxes: [] }
const receipt = { status: 'finalized', to_name: 'Jane Doe', paid_at: '2026-12-01', currency: 'GBP', items, taxes: [], amount_paid: 600 }
const letter = { name: 'Letter', subject: 'About the plan', body: 'Dear Jane,\n\nThank you.' }

/** kind, design, a field on the Design tab and what to type, what the paper then shows */
const CASES: [string, string, string | null, string][] = [
  ['invoices', 'headline', null, 'First line'],
  ['invoices', 'catalogue', null, 'First line'],
  ['invoices', 'statement', 'account', 'ACC-77'],
  ['invoices', 'stages', 'bill_title', 'Second part invoice'],
  ['invoices', 'folio', 'room', 'Blue room'],
  ['invoices', 'export', 'origin', 'Ghana'],
  ['receipts', 'thanks', null, 'First line'],
  ['receipts', 'certificate', null, 'Jane Doe'],
  ['receipts', 'rent', 'rent_home', 'Flat 9'],
  ['receipts', 'ticket', 'event', 'Night walk'],
  ['receipts', 'tag', null, 'First line'],
  ['letterheads', 'monogram', null, 'Thank you.'],
  ['letterheads', 'centred', null, 'Thank you.'],
  ['letterheads', 'spine', 'recipient', 'Acme Ltd'],
  ['letterheads', 'ground', 'recipient', 'Acme Ltd'],
  ['letterheads', 'window', 'contact_person', 'Ada T.'],
]

describe('document designs', () => {
  let org = ''
  let headers: Record<string, string> = {}

  before(() => {
    cy.request('POST', `${API}/auth/login`, { email: 'ada@example.test', password: 'Password123!' }).then(({ body }) => {
      org = `${API}/orgs/${body.data.organizations[0].id}`
      headers = { Authorization: `Bearer ${body.data.token}`, Accept: 'application/json' }
    })
  })
  beforeEach(() => {
    cy.viewport(1280, 1400)
    cy.session('ada', () => {
      cy.visit('/signin')
      cy.get('input[type="email"]').type('ada@example.test')
      cy.get('input[type="password"]').type('Password123!', { log: false })
      cy.contains('button', 'Sign in to Flowtali').click()
      cy.url({ timeout: 20000 }).should('include', '/app')
      cy.contains('button', 'Skip for now', { timeout: 10000 }).click()
    })
  })

  // `--env kind=receipts` runs one kind, so the three can run side by side.
  const only = Cypress.env('kind') as string | undefined
  CASES.filter(([kind]) => !only || kind === only).forEach(([kind, design, field, shows]) => {
    it(`${kind} ${design}`, () => {
      const body = { ...(kind === 'invoices' ? invoice : kind === 'receipts' ? receipt : letter), theme: design }
      cy.request({ method: 'POST', url: `${org}/${kind}`, headers, body }).then(({ body: saved }) => {
        const id = saved.data.id
        cy.intercept('PUT', `**/${kind}/${id}`).as('save')
        cy.visit(`/app/${kind}/${id}/edit`)
        cy.get(`main .sheet-${kind === 'letterheads' ? 'letter-' : ''}${design}`, { timeout: 15000 }).should('be.visible')
        if (field) {
          cy.contains('aside button', /^\s*Design\s*$/).click()
          cy.get(`aside [id$="-${field}"]`).clear().type(shows)
        }
        cy.get('main .sheet').should('contain', shows)
        cy.screenshot(`design-${design}`, { capture: 'viewport' })
        cy.contains('button', /^\s*Save( draft| changes)?\s*$/i).click()
        cy.wait('@save').its('response.statusCode').should('eq', 200)
        cy.visit(`/app/${kind}/${id}`)
        cy.get('.sheet', { timeout: 15000 }).should('contain', shows)
        if (field) {
          cy.request({ url: `${org}/${kind}/${id}`, headers }).its('body.data.details').should('have.property', field, shows)
        }
      })
    })
  })

  if (!only || only === 'invoices') it('a picture can be added to a catalogue line', () => {
    cy.request({ method: 'POST', url: `${org}/invoices`, headers, body: { ...invoice, theme: 'catalogue' } }).then(({ body: saved }) => {
      cy.visit(`/app/invoices/${saved.data.id}/edit`)
      cy.contains('aside button', /^\s*Items\s*$/).click()
      cy.intercept('POST', '**/media**').as('upload')
      cy.get('aside input[type="file"]').first().selectFile({ contents: Cypress.Buffer.from(PIXEL, 'base64'), fileName: 'bag.png', mimeType: 'image/png' }, { force: true })
      cy.wait('@upload').its('response.statusCode').should('be.oneOf', [200, 201])
      cy.get('main .sheet-catalogue img').should('have.length.at.least', 1)
    })
  })
})
