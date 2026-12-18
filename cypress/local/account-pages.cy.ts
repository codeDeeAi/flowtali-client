/// <reference types="cypress" />

// Every account form must submit with the Enter key, and follow the chosen language.
const fail = { statusCode: 422, body: { message: 'Stubbed' } }
const ok = { statusCode: 200, body: { data: {}, message: 'ok' } }

const open = (path: string, locale = 'en') =>
  cy.visit(path, {
    onBeforeLoad: (win) => {
      win.localStorage.clear()
      win.localStorage.setItem('locale-store', JSON.stringify({ current: locale }))
    },
  })

describe('account pages', () => {
  beforeEach(() => {
    cy.intercept('POST', '**/api/**', fail).as('post')
  })

  it('submits sign in with Enter', () => {
    open('/signin')
    cy.get('input[type=email]').type('ada@example.test')
    cy.get('input[type=password]').type('Password123!{enter}')
    cy.wait('@post').its('request.body').should('include', { email: 'ada@example.test' })
  })

  it('submits sign up with Enter', () => {
    open('/signup')
    cy.get('form input').eq(0).type('Ada')
    cy.get('form input').eq(1).type('Tester')
    cy.get('form [type=checkbox]').click({ force: true })
    cy.get('input[type=email]').type('new@example.test')
    cy.get('input[type=password]').type('Password123!{enter}')
    cy.wait('@post').its('request.body').should('include', { email: 'new@example.test' })
  })

  for (const path of ['/forgot-password', '/auth/magic-login', '/auth/verify-email']) {
    it(`submits ${path} with Enter and confirms`, () => {
      cy.intercept('POST', '**/api/**', ok).as('post')
      open(path)
      cy.get('input[type=email]').type('ada@example.test{enter}')
      cy.wait('@post')
      cy.contains('Check your email')
      cy.contains('ada@example.test')
    })
  }

  for (const path of ['/auth/mfa-verify', '/auth/mfa-setup']) {
    it(`submits ${path} with Enter`, () => {
      open(`${path}?user_id=1&email=ada@example.test`)
      cy.get('form input').type('A1B2C3{enter}')
      cy.wait('@post')
      cy.contains('Stubbed')
    })
  }

  it('submits a new password with Enter, and explains a mismatch', () => {
    open('/auth/reset-password?email=ada@example.test&token=A1B2C3')
    cy.get('input[type=password]').eq(0).type('Password123!')
    cy.get('input[type=password]').eq(1).type('different{enter}')
    cy.contains("The passwords don't match")
    cy.get('input[type=password]').eq(1).clear().type('Password123!{enter}')
    cy.wait('@post')
  })

  it('offers a new link after an expired one', () => {
    open('/auth/magic-login?user_id=1&token=old')
    cy.contains('This link has expired')
    cy.contains('button', 'Request a new link').click()
    cy.get('input[type=email]').should('be.visible')
  })

  it('follows the chosen language, including form errors', () => {
    open('/auth/reset-password?email=ada@example.test&token=A1B2C3', 'de')
    cy.contains('h1', 'Neues Passwort festlegen')
    cy.get('input[type=password]').eq(0).type('Password123!')
    cy.get('input[type=password]').eq(1).type('different{enter}')
    cy.contains('Die Passwörter stimmen nicht überein')
  })

  it('shows an invitation with the right Czech plural', () => {
    cy.intercept('GET', '**/api/v1/invitations/*', {
      body: { data: { email: 'new@example.test', role_ids: ['a', 'b'], organization: { name: 'Acme' }, invited_by: { name: 'Ada' } } },
    })
    open('/invitations/accept?token=abc', 'cs')
    cy.contains('Ada vás zve do organizace')
    cy.contains('2 přidělené role')
    cy.contains('button', 'Vytvořit účet a přidat se')
    cy.screenshot('invitation-cs', { capture: 'viewport' })
  })
})
