/// <reference types="cypress" />
// Needs a Business organisation: projects and members aren't in the other plans.

const day = (text: string | RegExp) => cy.get('[role=dialog] table').contains('.day:not(.out)', text)

describe('projects, members and form controls', () => {
  beforeEach(() => {
    cy.session('ada', () => {
      cy.visit('/signin')
      cy.get('input[type="email"]').type('ada@example.test')
      cy.get('input[type="password"]').type('Password123!{enter}', { log: false })
      cy.url({ timeout: 20000 }).should('include', '/app')
      // Only a first-time sign-in gets the welcome tour.
      cy.get('main h1', { timeout: 10000 })
      cy.wait(1500)
      cy.get('body').then(($b) => { const skip = $b.find('button:contains("Skip for now")'); if (skip.length) cy.wrap(skip.first()).click() })
    })
  })

  it('creates, changes and deletes a project', () => {
    const number = `PRJ-${Date.now()}`
    cy.intercept('POST', '**/projects').as('create')
    cy.visit('/app/projects/create')
    cy.get('#project-number').type(`${number}{enter}`)
    cy.contains('Enter a title.')
    cy.get('#project-title').should('be.focused').type('Harbour menus')

    cy.get('#project-currency').click()
    cy.contains('[role=option]', 'EUR').click()
    cy.get('#project-currency').should('contain', 'EUR').and('be.focused')

    cy.get('#project-start').click()
    cy.get('[role=dialog]').contains('button', 'Today').click()
    cy.get('#project-end').click()
    cy.get('[aria-label="Next month"]').click()
    day(/^15$/).click()
    cy.contains('[aria-label="Status"] button', 'Active').click()
    cy.contains('button', 'Create project').click()

    cy.wait('@create').its('request.body').should((body) => {
      const now = new Date()
      const pad = (n: number) => String(n).padStart(2, '0')
      const next = new Date(now.getFullYear(), now.getMonth() + 1, 15)
      expect(body.currency).to.eq('EUR')
      expect(body.status).to.eq('active')
      expect(body.start_date).to.eq(`${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`)
      expect(body.end_date).to.eq(`${next.getFullYear()}-${pad(next.getMonth() + 1)}-15`)
    })
    cy.contains('h1', 'Harbour menus')

    cy.get('#project-note').type('Menus approved')
    cy.contains('button', 'Add note').click()
    cy.contains('li', 'Menus approved')

    cy.contains('button', 'Add a file link').click()
    cy.get('#file-name').type('Brief')
    cy.get('#file-url').type('example.com/brief{enter}')
    cy.contains('a', 'Brief').should('have.attr', 'href', 'https://example.com/brief')

    cy.contains('a', /^Edit$/).click()
    cy.get('#project-title').should('have.value', 'Harbour menus').clear().type('Harbour café menus')
    cy.contains('button', 'Save changes').click()
    cy.contains('h1', 'Harbour café menus')

    cy.contains('button', /^Delete$/).click()
    cy.get('[role=dialog]').contains('button', /^Delete$/).click()
    cy.url().should('match', /\/app\/projects$/)
    cy.contains(number).should('not.exist')
  })

  it('works the select and the date picker from the keyboard', () => {
    cy.visit('/app/projects/create')
    cy.get('#project-currency').focus().type('{downarrow}')
    cy.get('[role=listbox]').should('be.visible')
    cy.get('#project-currency').type('gb{enter}')
    cy.get('#project-currency').should('contain', 'GBP')
    cy.get('#project-currency').type('{downarrow}{esc}')
    cy.get('[role=listbox]').should('not.exist')

    cy.get('#project-start').focus().type('{downarrow}')
    cy.focused().should('have.class', 'day').type('{rightarrow}')
    cy.focused().should('have.class', 'day').click()
    cy.get('[role=dialog]').should('not.exist')
    cy.get('#project-start').should('be.focused').and('not.contain', 'Pick a date')
    cy.get('#project-start').click()
    cy.get('[role=dialog]').contains('button', 'Clear').click()
    cy.get('#project-start').should('contain', 'Pick a date')
  })

  it('will not pick an end date before the start date', () => {
    cy.visit('/app/projects/create')
    cy.get('#project-start').click()
    cy.get('[aria-label="Next month"]').click()
    day(/^20$/).click()
    cy.get('#project-end').click()
    day(/^19$/).should('have.attr', 'aria-disabled', 'true').click()
    cy.get('[role=dialog]').should('exist')
    day(/^21$/).click()
    cy.get('#project-end').should('contain', '21')
  })

  it('invites someone and cancels it', () => {
    const guest = `guest-${Date.now()}@example.test`
    cy.visit('/app/members')
    cy.contains('tr', 'ada@example.test').should('contain', 'Ada Tester').and('contain', 'Owner')
    cy.contains('button', 'Invite someone').click()
    cy.get('#invite-email').type('not-an-address{enter}')
    cy.contains('Enter a full email address.')
    cy.get('#invite-email').clear().type(`${guest}{enter}`)
    cy.get('[data-toast=success]').should('be.visible').find('[aria-label="Close message"]').click()
    cy.get('[data-toast]').should('not.exist')
    cy.contains('li', guest).contains('button', 'Cancel invite').click()
    cy.contains('li', guest).should('not.exist')
  })

  it('opens the invoice from an invoice viewed notification', () => {
    cy.intercept('GET', '**/notifications?*', { body: { data: { data: [{ id: 'n1', type: 'invoice_viewed', title: 'Invoice INV-1 was opened', body: 'Folake has opened the invoice.', data: { invoice_id: 'abc' }, read_at: null, created_at: new Date().toISOString() }] } } })
    cy.intercept('GET', '**/notifications', { body: { data: { data: [{ id: 'n1', type: 'invoice_viewed', title: 'Invoice INV-1 was opened', body: 'Folake has opened the invoice.', data: { invoice_id: 'abc' }, read_at: null, created_at: new Date().toISOString() }] } } })
    cy.visit('/app/members')
    cy.get('button[aria-label*="otification"], button[aria-label*="unread"]').first().click()
    cy.contains('button', 'Invoice INV-1 was opened').click()
    cy.url().should('include', '/app/invoices/abc')
  })
})
