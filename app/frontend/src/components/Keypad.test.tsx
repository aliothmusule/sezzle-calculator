/** Tests for the keypad: every key emits the right event. */

import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import { Keypad } from './Keypad'

function renderKeypad(loading = false) {
  const handlers = {
    onDigit: vi.fn(),
    onOperator: vi.fn(),
    onEquals: vi.fn(),
    onClear: vi.fn(),
    onBackspace: vi.fn(),
  }
  render(<Keypad {...handlers} loading={loading} />)
  return handlers
}

describe('Keypad', () => {
  it('emits digits', async () => {
    const user = userEvent.setup()
    const { onDigit } = renderKeypad()
    await user.click(screen.getByRole('button', { name: '7' }))
    await user.click(screen.getByRole('button', { name: '0' }))
    expect(onDigit).toHaveBeenCalledWith('7')
    expect(onDigit).toHaveBeenCalledWith('0')
  })

  it('emits the decimal point', async () => {
    const user = userEvent.setup()
    const { onDigit } = renderKeypad()
    await user.click(screen.getByRole('button', { name: 'Decimal point' }))
    expect(onDigit).toHaveBeenCalledWith('.')
  })

  it('emits the four binary operators', async () => {
    const user = userEvent.setup()
    const { onOperator } = renderKeypad()
    await user.click(screen.getByRole('button', { name: 'Add' }))
    await user.click(screen.getByRole('button', { name: 'Subtract' }))
    await user.click(screen.getByRole('button', { name: 'Multiply' }))
    await user.click(screen.getByRole('button', { name: 'Divide' }))
    expect(onOperator).toHaveBeenCalledWith('add')
    expect(onOperator).toHaveBeenCalledWith('subtract')
    expect(onOperator).toHaveBeenCalledWith('multiply')
    expect(onOperator).toHaveBeenCalledWith('divide')
  })

  it('emits power, square root and percentage', async () => {
    const user = userEvent.setup()
    const { onOperator } = renderKeypad()
    await user.click(screen.getByRole('button', { name: 'Power' }))
    await user.click(screen.getByRole('button', { name: 'Square root' }))
    await user.click(screen.getByRole('button', { name: 'Percentage' }))
    expect(onOperator).toHaveBeenCalledWith('power')
    expect(onOperator).toHaveBeenCalledWith('sqrt')
    expect(onOperator).toHaveBeenCalledWith('percentage')
  })

  it('emits equals, clear and backspace', async () => {
    const user = userEvent.setup()
    const { onEquals, onClear, onBackspace } = renderKeypad()
    await user.click(screen.getByRole('button', { name: 'Equals' }))
    await user.click(screen.getByRole('button', { name: 'Clear' }))
    await user.click(screen.getByRole('button', { name: 'Backspace' }))
    expect(onEquals).toHaveBeenCalled()
    expect(onClear).toHaveBeenCalled()
    expect(onBackspace).toHaveBeenCalled()
  })

  it('shows Calculating… and disables = while loading', () => {
    renderKeypad(true)
    const equals = screen.getByRole('button', { name: 'Equals' })
    expect(equals).toHaveTextContent('Calculating…')
    expect(equals).toBeDisabled()
  })
})
