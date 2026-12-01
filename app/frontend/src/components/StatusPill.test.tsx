/** Tests for the backend status pill. */

import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'

import { StatusPill } from './StatusPill'

describe('StatusPill', () => {
  it('shows online when the backend answers', () => {
    render(<StatusPill online={true} />)
    expect(screen.getByText('Backend online')).toBeInTheDocument()
  })

  it('shows offline when the backend does not answer', () => {
    render(<StatusPill online={false} />)
    expect(screen.getByText('Backend offline')).toBeInTheDocument()
  })

  it('shows checking while the status is unknown', () => {
    render(<StatusPill online={null} />)
    expect(screen.getByText('Checking backend…')).toBeInTheDocument()
  })
})
