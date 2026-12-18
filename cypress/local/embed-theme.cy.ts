/// <reference types="cypress" />

// The palette behind an embed must match the host's background.
const open = (appearance?: Record<string, string>) => {
  cy.intercept('POST', '**/api/v1/embed/verify', {
    body: { data: { org_id: 'org', permissions: ['invoices.read', 'invoices.create'], user_reference: 'u1' } },
  })
  cy.intercept('GET', '**/api/v1/embed/**', { body: { data: [] } })
  cy.visit('/embed/invoices?token=test')
  cy.get('.embed-root h1').should('be.visible')
  if (appearance) cy.window().then((win) => win.postMessage({ type: 'FLOWTALI_THEME', appearance }, '*'))
}

describe('embed theme', () => {
  it('is dark when the host sets nothing', () => {
    open()
    cy.get('html').should('have.attr', 'data-theme', 'dark')
    cy.screenshot('embed-default', { capture: 'viewport' })
  })

  it('uses the light palette on a light background', () => {
    open({ primaryColor: '#6366f1', backgroundColor: '#ffffff', textColor: '#111827' })
    cy.get('html').should('have.attr', 'data-theme', 'light')
    cy.screenshot('embed-light', { capture: 'viewport' })
  })

  it('stays dark on a dark background', () => {
    open({ primaryColor: '#f59e0b', backgroundColor: '#111827', textColor: '#f9fafb' })
    cy.get('html').should('have.attr', 'data-theme', 'dark')
  })
})
