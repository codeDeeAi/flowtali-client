/// <reference types="cypress" />

const iphone = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1'
const asIphone = { onBeforeLoad: (win: Window) => Object.defineProperty(win.navigator, 'userAgent', { value: iphone }) }

describe('installing on an iPhone', () => {
  beforeEach(() => cy.viewport(390, 844))

  it('suggests it on the home page, shows the steps, then stays quiet', () => {
    cy.visit('/', asIphone)
    cy.contains('aside', 'Install Flowtali', { timeout: 10000 }).contains('button', 'Install').click()
    cy.get('[role=dialog]').should('contain', 'Tap Share').and('contain', 'Add to Home Screen').contains('button', 'Done').click()
    cy.visit('/', asIphone)
    cy.wait(3500)
    cy.get('aside[aria-label="Install Flowtali"]').should('not.exist')
  })

  it('never suggests it to a client opening an invoice', () => {
    cy.visit('/share/i/unknown', asIphone)
    cy.wait(3500)
    cy.get('aside[aria-label="Install Flowtali"]').should('not.exist')
  })
})
