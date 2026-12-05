import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { BrowserRouter } from 'react-router-dom'

describe('Example Test', () => {
  it('should render basic component', () => {
    render(
      <BrowserRouter>
        <div>Test Component</div>
      </BrowserRouter>
    )
    expect(screen.getByText('Test Component')).toBeInTheDocument()
  })
})