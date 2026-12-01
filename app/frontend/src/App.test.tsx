/** Smoke test for the App shell: the hook, the components and the API
 * client wired together (the API itself is mocked). */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import App from './App'

vi.mock('./api', () => ({
  calculate: vi.fn(),
  getHistory: vi.fn(),
  clearHistory: vi.fn(),
  checkHealth: vi.fn(),
}))

import { calculate, checkHealth, getHistory } from './api'

const mockCalculate = vi.mocked(calculate)
const mockGetHistory = vi.mocked(getHistory)
const mockCheckHealth = vi.mocked(checkHealth)

beforeEach(() => {
  vi.resetAllMocks()
  mockCheckHealth.mockResolvedValue(true)
  mockGetHistory.mockResolvedValue([])
  mockCalculate.mockResolvedValue({
    id: 'id-1',
    result: '19',
    expression: '12 + 7',
  })
})

describe('App', () => {
  it('renders the calculator, the online pill and the empty tape', async () => {
    render(<App />)
    expect(
      screen.getByRole('heading', { name: 'Sezzle Calculator' }),
    ).toBeInTheDocument()
    await waitFor(() =>
      expect(screen.getByText('Backend online')).toBeInTheDocument(),
    )
    expect(
      screen.getByText('No calculations yet — your tape will appear here.'),
    ).toBeInTheDocument()
  })

  it('calculates through the real hook when keys are pressed', async () => {
    const user = userEvent.setup()
    render(<App />)
    await waitFor(() =>
      expect(screen.getByText('Backend online')).toBeInTheDocument(),
    )
    await user.click(screen.getByRole('button', { name: '1' }))
    await user.click(screen.getByRole('button', { name: '2' }))
    await user.click(screen.getByRole('button', { name: 'Add' }))
    await user.click(screen.getByRole('button', { name: '7' }))
    await user.click(screen.getByRole('button', { name: 'Equals' }))
    await waitFor(() =>
      expect(screen.getByText('12 + 7 = 19')).toBeInTheDocument(),
    )
    expect(mockCalculate).toHaveBeenCalledWith('add', '12', '7')
  })

  it('shows the offline pill when the backend does not answer', async () => {
    mockCheckHealth.mockResolvedValue(false)
    render(<App />)
    await waitFor(() =>
      expect(screen.getByText('Backend offline')).toBeInTheDocument(),
    )
  })
})
