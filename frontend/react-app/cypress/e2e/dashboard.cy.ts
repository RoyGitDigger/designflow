describe('Dashboard', () => {
  beforeEach(() => {
    cy.visit('/')
  })

  it('displays dashboard title', () => {
    cy.contains('Dashboard').should('be.visible')
  })

  it('navigates to upload page', () => {
    cy.contains('Upload').click()
    cy.url().should('include', '/upload')
  })

  it('displays asset statistics', () => {
    cy.contains('Total Assets').should('be.visible')
    cy.contains('In Review').should('be.visible')
    cy.contains('Approved').should('be.visible')
  })
})
