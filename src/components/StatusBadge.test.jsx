import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import StatusBadge from './StatusBadge.jsx'

describe('StatusBadge', () => {
  it('renders amber calibrate label', () => {
    const { container } = render(<StatusBadge status="calibrate" />)
    expect(screen.getByText('Calibrar')).toBeInTheDocument()
    expect(container.querySelector('.badge-calibrate')).toBeTruthy()
  })
  it('renders red reduce label', () => {
    render(<StatusBadge status="reduce" />)
    expect(screen.getByText('Bajar peso')).toBeInTheDocument()
  })
  it('renders neutral set label', () => {
    render(<StatusBadge status="set" />)
    expect(screen.getByText('Confirmado')).toBeInTheDocument()
  })
})
