import { render, screen } from '@testing-library/react'
import { BrowserRouter } from 'react-router-dom'
import Layout from '../Layout'

describe('Layout', () => {
  it('renders sidebar and header', () => {
    render(
      <BrowserRouter>
        <Layout />
      </BrowserRouter>
    )
    expect(screen.getByText('DesignFlow')).toBeInTheDocument()
  })
})
