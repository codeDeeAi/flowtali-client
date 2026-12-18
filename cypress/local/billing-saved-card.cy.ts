/// <reference types="cypress" />
// Every payment call is answered here, so no gateway is ever contacted.

const card = { brand: 'visa', last4: '4081', exp_month: '12', exp_year: '2090', expired: false }
const subscription = (slug: string, name: string, saved = card) => ({
  id: 's1', status: 'active', billing_interval: 'monthly', billing_currency: 'NGN', current_period_start: '2026-12-01T00:00:00Z', current_period_end: '2027-01-01T00:00:00Z',
  cancelled_at: null, is_active: true, has_usable_access: true, free_window_expired: false, free_access_ends_at: null, auto_renew: true,
  card: saved, saved_cards: { NGN: saved, USD: null }, plan: { id: slug, slug, name, features: {} },
})
const answer = (state: string, reason: string | null = null, slug = 'pro', name = 'Pro') =>
  ({ body: { data: { state, reason, reference: 'ft-sub-1', subscription: subscription(slug, name) } } })

describe('upgrading with the saved card', () => {
  beforeEach(() => {
    cy.session('ada-billing', () => {
      cy.visit('/signin')
      cy.get('input[type="email"]').type('ada@example.test')
      cy.get('input[type="password"]').type('Password123!{enter}', { log: false })
      cy.url({ timeout: 20000 }).should('include', '/app')
      cy.contains('button', 'Skip for now', { timeout: 10000 }).click()
    })
    cy.intercept('GET', '**/subscription', { body: { data: subscription('pro', 'Pro') } })
    cy.intercept('POST', '**/subscription/initialize', { statusCode: 500, body: {} }).as('checkout')
  })

  const choose = () => {
    cy.visit('/app/billing')
    cy.contains('button', 'Upgrade to Business', { timeout: 10000 }).click()
  }

  it('shows the price and card, charges once and changes the plan', () => {
    cy.intercept('POST', '**/subscription/upgrade', { ...answer('succeeded', null, 'business', 'Business'), delay: 600 }).as('pay')
    choose()
    cy.get('[role=dialog]').should('contain', 'Visa ending in 4081').and('contain', 'Business, monthly')
    cy.get('[data-test=amount]').should('contain', '18,000.00')
    cy.wait(500)
    cy.screenshot('saved-card-confirm', { capture: 'viewport' })
    cy.contains('[role=dialog] button', 'Pay ₦').dblclick()
    cy.wait('@pay').its('request.body').should('deep.equal', { plan: 'business', interval: 'monthly', currency: 'NGN', confirmed_amount: 1800000, confirmed_last4: '4081' })
    cy.contains('Subscription activated')
    cy.get('[role=dialog]').should('not.exist')
    cy.get('@pay.all').should('have.length', 1)
    cy.get('@checkout.all').should('have.length', 0)
  })

  it('waits for a pending payment', () => {
    cy.intercept('POST', '**/subscription/upgrade', answer('pending'))
    cy.intercept('GET', '**/subscription/upgrade/ft-sub-1', answer('succeeded', null, 'business', 'Business'))
    choose()
    cy.contains('[role=dialog] button', 'Pay ₦').click()
    cy.contains('[role=dialog]', 'won’t be charged twice')
    cy.contains('Subscription activated', { timeout: 8000 })
  })

  it('explains a refused card on a phone and offers another way to pay', () => {
    cy.viewport(390, 844)
    cy.intercept('POST', '**/subscription/upgrade', answer('failed', 'authentication_required'))
    choose()
    cy.screenshot('saved-card-phone', { capture: 'viewport' })
    cy.contains('[role=dialog] button', 'Pay ₦').click()
    cy.contains('[role=alert]', 'confirm this payment yourself').should('contain', 'you’re still on Pro')
    cy.screenshot('saved-card-refused', { capture: 'viewport' })
    cy.contains('button', 'Pay another way').click()
    cy.contains('How would you like to pay for Business?')
  })

  it('goes to checkout in a currency the card can’t pay in', () => {
    cy.visit('/app/billing')
    cy.contains('₦18,000', { timeout: 10000 })
    cy.contains('button', 'USD').click()
    cy.contains('button', 'Upgrade to Business').click()
    cy.contains('Your saved card pays in NGN')
  })
})
