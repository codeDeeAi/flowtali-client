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

const quote = (over = {}) => ({ body: { data: {
  later: false, starts_at: '2026-12-18T00:00:00Z', currency: 'NGN', price: 1800000, credit: 533333, amount: 1266667, needs_card: false, renews_at: '2027-01-18T00:00:00Z', ...over,
} } })

describe('changing plan', () => {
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
    cy.intercept('GET', '**/subscription/quote*', quote()).as('quote')
  })

  const choose = () => {
    cy.visit('/app/billing')
    cy.contains('button', 'Upgrade to Business', { timeout: 10000 }).click()
  }

  it('shows the price and card, charges once and changes the plan', () => {
    cy.intercept('POST', '**/subscription/upgrade', { ...answer('succeeded', null, 'business', 'Business'), delay: 600 }).as('pay')
    choose()
    cy.get('[role=dialog]').should('contain', 'Visa ending in 4081').and('contain', 'Business, monthly')
    cy.get('[data-test=amount]').should('contain', '12,666.67')
    cy.get('[data-test=credit]').should('contain', 'Unused days on Pro').and('contain', '-₦5,333.33')
    cy.wait(500)
    cy.screenshot('saved-card-confirm', { capture: 'viewport' })
    cy.contains('[role=dialog] button', 'Pay ₦').dblclick()
    cy.wait('@pay').its('request.body').should('deep.equal', { plan: 'business', interval: 'monthly', currency: 'NGN', confirmed_amount: 1266667, confirmed_last4: '4081' })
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

  it('plans a cheaper plan for the renewal and can undo it', () => {
    const business = subscription('business', 'Business')
    cy.intercept('GET', '**/subscription', { body: { data: business } })
    cy.intercept('GET', '**/subscription/quote*', quote({ later: true, price: 800000, credit: 0, amount: 0, starts_at: business.current_period_end }))
    cy.intercept('POST', '**/subscription/plan-change', { body: { data: { ...business, next_plan: { slug: 'pro', name: 'Pro', interval: 'monthly' } } } }).as('plan')
    cy.intercept('DELETE', '**/subscription/plan-change', { body: { data: { ...business, next_plan: null } } }).as('undo')
    cy.visit('/app/billing')
    cy.contains('button', 'Switch to Pro', { timeout: 10000 }).click()
    cy.get('[role=dialog]').should('contain', 'nothing is charged today').and('contain', '₦8,000.00 a month')
    cy.wait(400)
    cy.screenshot('plan-later', { capture: 'viewport' })
    cy.contains('[role=dialog] button', 'Switch to Pro').click()
    cy.wait('@plan').its('request.body').should('deep.equal', { plan: 'pro', interval: 'monthly' })
    cy.get('[data-test=next-plan]').should('contain', 'Changes to Pro, monthly')
    cy.contains('button', 'Starts').should('be.disabled')
    cy.screenshot('plan-planned', { capture: 'viewport' })
    cy.contains('button', 'Keep Business').click()
    cy.wait('@undo')
    cy.get('[data-test=next-plan]').should('not.exist')
  })

  it('needs no payment when unused days cover the price', () => {
    cy.intercept('GET', '**/subscription/quote*', quote({ credit: 5333333, amount: 0, renews_at: '2027-03-17T00:00:00Z' }))
    cy.intercept('POST', '**/subscription/initialize', { body: { data: { payment_url: null, reference: null, amount: 0, currency: 'NGN' } } }).as('free')
    choose()
    cy.get('[role=dialog]').should('contain', 'nothing to pay').and('contain', 'March 17, 2027')
    cy.wait(400)
    cy.screenshot('plan-covered', { capture: 'viewport' })
    cy.contains('[role=dialog] button', 'Switch to Business').click()
    cy.wait('@free')
    cy.contains('Subscription activated')
  })

  it('shows the plan but no buttons to someone who can’t change settings', () => {
    cy.intercept('GET', '**/api/v1/**', (req) => req.continue((res) => {
      const strip = (o: unknown): void => {
        if (!o || typeof o !== 'object') return
        for (const [k, v] of Object.entries(o)) {
          if (k === 'permissions' && Array.isArray(v)) (o as Record<string, unknown>)[k] = v.filter((p) => p !== 'settings.update')
          else strip(v)
        }
      }
      strip(res.body)
    }))
    cy.intercept('GET', '**/subscription', { body: { data: subscription('pro', 'Pro') } })
    cy.visit('/app/billing', { onBeforeLoad: (win) => {
      for (const store of [win.localStorage, win.sessionStorage]) {
        for (const key of Object.keys(store)) {
          const v = store.getItem(key)
          if (v?.includes('settings.update')) store.setItem(key, v.replaceAll('"settings.update"', '"x"'))
        }
      }
    } })
    cy.contains('Only people who can change settings', { timeout: 10000 })
    cy.contains('Business')
    cy.contains('button', 'Upgrade to').should('not.exist')
    cy.contains('button', 'Cancel plan').should('not.exist')
    cy.contains('button', 'Change card').should('not.exist')
    cy.screenshot('billing-read-only', { capture: 'viewport' })
  })
})
