describe('Upload Page', () => {
  beforeEach(() => {
    cy.visit('/upload')
  })

  it('displays upload form', () => {
    cy.contains('Upload Asset').should('be.visible')
    cy.get('input[type="file"]').should('exist')
    cy.get('input[placeholder="Enter asset name"]').should('exist')
  })

  it('submits form with valid data', () => {
    cy.get('input[placeholder="Enter asset name"]').type('Test Asset')
    cy.get('textarea[placeholder="Describe your design asset..."]').type('Test Description')
    cy.get('input[placeholder="e.g. Footwear, Apparel"]').type('Design Team')
    
    // Simulate attaching a mock file
    cy.get('input[type="file"]').selectFile({
      contents: Buffer.from('mock file content'),
      fileName: 'test-swatch.jpg',
      mimeType: 'image/jpeg',
    }, { force: true })

    cy.contains('Upload Asset').click()
  })
})
