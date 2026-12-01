/** Tests for Display 1: expression line, big value line, error line. */

import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'

import { Display } from './Display'

describe('Display', () => {
  it('renders the expression and the value', () => {
    render(<Display expression="12 + 7" value="19" error={null} />)
    expect(screen.getByText('12 + 7')).toBeInTheDocument()
    expect(screen.getByText('19')).toBeInTheDocument()
  })

  it('formats the value for display', () => {
    render(<Display expression="0.1 + 0.2" value="0.3000000000" error={null} />)
    expect(screen.getByText('0.3')).toBeInTheDocument()
  })

  it('shows the error in-line when present', () => {
    render(
      <Display
        expression="1 ÷ 0"
        value="0"
        error="Division by zero is not allowed"
      />,
    )
    expect(
      screen.getByText('Division by zero is not allowed'),
    ).toBeInTheDocument()
  })

  it('shows no error line when there is no error', () => {
    render(<Display expression="" value="0" error={null} />)
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })
})
