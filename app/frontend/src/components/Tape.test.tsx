/** Tests for Display 2, the paper tape. */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import type { HistoryEntry } from '../types'
import { copyText } from '../utils/clipboard'
import { Tape } from './Tape'

vi.mock('../utils/clipboard', () => ({ copyText: vi.fn() }))

const mockCopyText = vi.mocked(copyText)

function entry(overrides: Partial<HistoryEntry> = {}): HistoryEntry {
  return {
    id: 'id-1',
    timestamp: '2026-12-04T10:15:00Z',
    operation: 'add',
    a: '12',
    b: '7',
    result: '19',
    expression: '12 + 7',
    ...overrides,
  }
}

const newer = entry({ id: 'id-2', expression: '3 × 4', result: '12', a: '3', b: '4', operation: 'multiply' })
const older = entry()

describe('Tape', () => {
  beforeEach(() => {
    vi.stubGlobal('confirm', vi.fn(() => true))
    mockCopyText.mockResolvedValue(true)
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('renders entries newest first', () => {
    render(
      <Tape
        entries={[newer, older]}
        unavailable={false}
        onReuse={vi.fn()}
        onRecall={vi.fn()}
        onClear={vi.fn()}
      />,
    )
    const items = screen.getAllByRole('listitem')
    expect(items[0]).toHaveTextContent('3 × 4')
    expect(items[1]).toHaveTextContent('12 + 7')
  })

  it('clicking a result calls onReuse with the result', async () => {
    const user = userEvent.setup()
    const onReuse = vi.fn()
    render(
      <Tape
        entries={[older]}
        unavailable={false}
        onReuse={onReuse}
        onRecall={vi.fn()}
        onClear={vi.fn()}
      />,
    )
    await user.click(screen.getByRole('button', { name: '19' }))
    expect(onReuse).toHaveBeenCalledWith('19')
  })

  it('clicking an expression calls onRecall with the entry', async () => {
    const user = userEvent.setup()
    const onRecall = vi.fn()
    render(
      <Tape
        entries={[older]}
        unavailable={false}
        onReuse={vi.fn()}
        onRecall={onRecall}
        onClear={vi.fn()}
      />,
    )
    await user.click(screen.getByRole('button', { name: '12 + 7' }))
    expect(onRecall).toHaveBeenCalledWith(older)
  })

  it('shows the empty state when there are no entries', () => {
    render(
      <Tape
        entries={[]}
        unavailable={false}
        onReuse={vi.fn()}
        onRecall={vi.fn()}
        onClear={vi.fn()}
      />,
    )
    expect(
      screen.getByText('No calculations yet — your tape will appear here.'),
    ).toBeInTheDocument()
  })

  it('shows the offline notice when history is unavailable', () => {
    render(
      <Tape
        entries={[]}
        unavailable={true}
        onReuse={vi.fn()}
        onRecall={vi.fn()}
        onClear={vi.fn()}
      />,
    )
    expect(
      screen.getByText('History unavailable — is the backend running?'),
    ).toBeInTheDocument()
  })

  it('shows cached entries together with the offline notice', () => {
    render(
      <Tape
        entries={[older]}
        unavailable={true}
        onReuse={vi.fn()}
        onRecall={vi.fn()}
        onClear={vi.fn()}
      />,
    )
    expect(
      screen.getByText('History unavailable — is the backend running?'),
    ).toBeInTheDocument()
    expect(screen.getByText('12 + 7')).toBeInTheDocument()
    expect(
      within(
        screen.getByRole('button', { name: 'Copiar total exacto' }),
      ).getByText('19'),
    ).toBeInTheDocument()
  })

  it('shows the running total of the tape', () => {
    render(
      <Tape
        entries={[newer, older]}
        unavailable={false}
        onReuse={vi.fn()}
        onRecall={vi.fn()}
        onClear={vi.fn()}
      />,
    )
    expect(screen.getByText('Running total:')).toBeInTheDocument()
    expect(screen.getByText('31')).toBeInTheDocument()
  })

  it('asks for confirmation and calls onClear', async () => {
    const user = userEvent.setup()
    const onClear = vi.fn()
    render(
      <Tape
        entries={[older]}
        unavailable={false}
        onReuse={vi.fn()}
        onRecall={vi.fn()}
        onClear={onClear}
      />,
    )
    await user.click(screen.getByRole('button', { name: 'Clear tape' }))
    expect(window.confirm).toHaveBeenCalled()
    expect(onClear).toHaveBeenCalled()
  })

  it('does not clear when the confirmation is declined', async () => {
    const user = userEvent.setup()
    vi.stubGlobal('confirm', vi.fn(() => false))
    const onClear = vi.fn()
    render(
      <Tape
        entries={[older]}
        unavailable={false}
        onReuse={vi.fn()}
        onRecall={vi.fn()}
        onClear={onClear}
      />,
    )
    await user.click(screen.getByRole('button', { name: 'Clear tape' }))
    expect(onClear).not.toHaveBeenCalled()
  })

  it('disables Clear tape when the tape is empty', () => {
    render(
      <Tape
        entries={[]}
        unavailable={false}
        onReuse={vi.fn()}
        onRecall={vi.fn()}
        onClear={vi.fn()}
      />,
    )
    expect(screen.getByRole('button', { name: 'Clear tape' })).toBeDisabled()
  })

  it('shows the raw timestamp when it is not a valid date', () => {
    const bad = entry({ timestamp: 'not-a-date' })
    render(
      <Tape
        entries={[bad]}
        unavailable={false}
        onReuse={vi.fn()}
        onRecall={vi.fn()}
        onClear={vi.fn()}
      />,
    )
    expect(screen.getByText('not-a-date')).toBeInTheDocument()
  })

  it('uses the singular in the confirmation for one entry', async () => {
    const user = userEvent.setup()
    const confirmMock = vi.fn(() => true)
    vi.stubGlobal('confirm', confirmMock)
    render(
      <Tape
        entries={[older]}
        unavailable={false}
        onReuse={vi.fn()}
        onRecall={vi.fn()}
        onClear={vi.fn()}
      />,
    )
    await user.click(screen.getByRole('button', { name: 'Clear tape' }))
    expect(confirmMock).toHaveBeenCalledWith(
      'Clear the tape? This removes all 1 entry.',
    )
  })

  it('copies the exact (unformatted) total when the total is clicked', async () => {
    const user = userEvent.setup()
    const big = entry({
      id: 'id-3',
      expression: '1234.56 + 0',
      result: '1234.56',
      a: '1234.56',
      b: '0',
    })
    const small = entry({
      id: 'id-4',
      expression: '0.04 + 0',
      result: '0.04',
      a: '0.04',
      b: '0',
    })
    render(
      <Tape
        entries={[big, small]}
        unavailable={false}
        onReuse={vi.fn()}
        onRecall={vi.fn()}
        onClear={vi.fn()}
      />,
    )
    // Displayed grouped, copied exact.
    expect(screen.getByText('1,234.6')).toBeInTheDocument()
    await user.click(
      screen.getByRole('button', { name: 'Copiar total exacto' }),
    )
    expect(mockCopyText).toHaveBeenCalledWith('1234.6')
    expect(screen.getByText('Copiado')).toBeInTheDocument()
  })

  it('shows "Copiado" for 2 seconds, then the total again', async () => {
    render(
      <Tape
        entries={[older]}
        unavailable={false}
        onReuse={vi.fn()}
        onRecall={vi.fn()}
        onClear={vi.fn()}
      />,
    )
    const totalButton = screen.getByRole('button', {
      name: 'Copiar total exacto',
    })
    fireEvent.click(totalButton)
    expect(await screen.findByText('Copiado')).toBeInTheDocument()
    await waitFor(
      () =>
        expect(within(totalButton).getByText('19')).toBeInTheDocument(),
      { timeout: 3000 },
    )
  }, 10000)

  it('shows no feedback when the copy fails', async () => {
    const user = userEvent.setup()
    mockCopyText.mockResolvedValueOnce(false)
    render(
      <Tape
        entries={[older]}
        unavailable={false}
        onReuse={vi.fn()}
        onRecall={vi.fn()}
        onClear={vi.fn()}
      />,
    )
    await user.click(
      screen.getByRole('button', { name: 'Copiar total exacto' }),
    )
    expect(screen.queryByText('Copiado')).not.toBeInTheDocument()
    expect(
      within(
        screen.getByRole('button', { name: 'Copiar total exacto' }),
      ).getByText('19'),
    ).toBeInTheDocument()
  })

  it('re-clicking while "Copiado" shows restarts the 2-second feedback', async () => {
    render(
      <Tape
        entries={[older]}
        unavailable={false}
        onReuse={vi.fn()}
        onRecall={vi.fn()}
        onClear={vi.fn()}
      />,
    )
    const totalButton = screen.getByRole('button', {
      name: 'Copiar total exacto',
    })
    fireEvent.click(totalButton)
    expect(await screen.findByText('Copiado')).toBeInTheDocument()
    // Second click while the feedback is showing: clears the pending
    // timer and starts a fresh 2 seconds.
    fireEvent.click(totalButton)
    expect(screen.getByText('Copiado')).toBeInTheDocument()
    await waitFor(
      () =>
        expect(within(totalButton).getByText('19')).toBeInTheDocument(),
      { timeout: 3000 },
    )
  }, 10000)

  it('disables the copyable total when the tape is empty', () => {
    render(
      <Tape
        entries={[]}
        unavailable={false}
        onReuse={vi.fn()}
        onRecall={vi.fn()}
        onClear={vi.fn()}
      />,
    )
    expect(
      screen.getByRole('button', { name: 'Copiar total exacto' }),
    ).toBeDisabled()
  })
})
