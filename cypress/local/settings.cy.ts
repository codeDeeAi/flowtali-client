/// <reference types="cypress" />

describe('settings', () => {
  beforeEach(() => {
    cy.session('ada', () => {
      cy.visit('/signin')
      cy.get('input[type="email"]').type('ada@example.test')
      cy.get('input[type="password"]').type('Password123!{enter}', { log: false })
      cy.url({ timeout: 20000 }).should('include', '/app')
      cy.contains('button', 'Skip for now', { timeout: 10000 }).click()
    })
  })

  it('keeps the open section in the address', () => {
    cy.visit('/app/settings')
    cy.contains('nav[aria-label="Settings"] button', 'Notifications').click()
    cy.url().should('include', 'tab=notifications')
    cy.reload()
    cy.contains('h2', 'Notification Preferences')
  })

  it('saves general settings', () => {
    cy.visit('/app/settings')
    cy.get('#org-tax').clear().type('7.5')
    cy.contains('button', 'Save Changes').click()
    cy.contains('[role=status]', 'Saved')
    cy.reload()
    cy.get('#org-tax').should('have.value', '7.5')
  })

  it('saves two-factor without touching the hidden IP allowlist', () => {
    cy.intercept('PUT', '**/settings/security', { body: { data: { require_mfa: true, ip_allowlist: ['10.0.0.1'] } } }).as('save')
    cy.visit('/app/settings?tab=security')
    cy.get('input[role=switch]').should('have.length', 1).check({ force: true })
    cy.contains('IP Allowlist').should('not.exist')
    cy.contains('button', 'Save Security Settings').click()
    cy.wait('@save').its('request.body').should('deep.equal', { require_mfa: true })
  })

  it('says so when saving fails, and stays shut when loading fails', () => {
    cy.intercept('PUT', '**/settings/general', { statusCode: 500, body: {} })
    cy.visit('/app/settings')
    cy.get('#org-name').should('not.have.value', '')
    cy.contains('button', 'Save Changes').click()
    cy.contains('Your changes were not saved')

    cy.intercept('GET', '**/orgs/*/settings', { statusCode: 500, body: {} })
    cy.visit('/app/settings')
    cy.contains('could not be loaded')
    cy.get('#org-name').should('not.exist')
  })
})
