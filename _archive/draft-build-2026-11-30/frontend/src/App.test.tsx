import { fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App'

const fetchMock = vi.fn()

function mockFetch(
  routes: Record<string, { ok: boolean; body: unknown }>,
  healthOk = true,
) {
  fetchMock.mockImplementation(async (url: string) => {
    if (url.endsWith('/api/health')) {
      return {
        ok: healthOk,
        json: async () => ({ status: healthOk ? 'ok' : 'down' }),
      }
    }
    const route = Object.entries(routes).find(([path]) =>
      url.endsWith(path),
    )?.[1]
    if (!route) throw new Error(`Unexpected fetch URL: ${url}`)
    return { ok: route.ok, json: async () => route.body }
  })
}

beforeEach(() => {
  fetchMock.mockReset()
  vi.stubGlobal('fetch', fetchMock)
})

afterEach(() => {
  vi.unstubAllGlobals()
})

function typeNumbers(first: string, second: string) {
  fireEvent.change(screen.getByLabelText('First number'), {
    target: { value: first },
  })
  fireEvent.change(screen.getByLabelText('Second number'), {
    target: { value: second },
  })
}

describe('App', () => {
  it('renders the calculator with inputs and all operations', async () => {
    mockFetch({})
    render(<App />)
    expect(
      screen.getByRole('heading', { name: 'Calculator' }),
    ).toBeInTheDocument()
    expect(screen.getByLabelText('First number')).toBeInTheDocument()
    expect(screen.getByLabelText('Second number')).toBeInTheDocument()
    for (const label of [
      'Add',
      'Subtract',
      'Multiply',
      'Divide',
      'Power',
      'Square root',
      'Percentage',
    ]) {
      expect(
        screen.getByRole('button', { name: new RegExp(label, 'i') }),
      ).toBeInTheDocument()
    }
    await screen.findByText(/Backend connected/)
  })

  it('shows the backend result for 2 + 3', async () => {
    mockFetch({ '/api/add': { ok: true, body: { result: 5 } } })
    render(<App />)
    typeNumbers('2', '3')
    fireEvent.click(screen.getByRole('button', { name: 'Calculate' }))
    await screen.findByText('5')
    expect(fetchMock).toHaveBeenCalledWith(
      'http://localhost:8000/api/add',
      expect.objectContaining({ body: JSON.stringify({ a: 2, b: 3 }) }),
    )
  })

  it('shows the backend error for division by zero', async () => {
    mockFetch({
      '/api/divide': {
        ok: false,
        body: { error: 'Division by zero is not allowed' },
      },
    })
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: /Divide/i }))
    typeNumbers('1', '0')
    fireEvent.click(screen.getByRole('button', { name: 'Calculate' }))
    await screen.findByRole('alert')
    expect(
      screen.getByText('Division by zero is not allowed'),
    ).toBeInTheDocument()
  })

  it('validates empty input locally without calling the API', async () => {
    mockFetch({})
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: 'Calculate' }))
    await screen.findByRole('alert')
    expect(
      screen.getByText('Please enter a valid number in the first field.'),
    ).toBeInTheDocument()
    // Only the health check on mount should have run.
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('sends only the first number for square root', async () => {
    mockFetch({ '/api/sqrt': { ok: true, body: { result: 4 } } })
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: /Square root/i }))
    fireEvent.change(screen.getByLabelText('First number'), {
      target: { value: '16' },
    })
    expect(screen.getByLabelText('Second number')).toBeDisabled()
    fireEvent.click(screen.getByRole('button', { name: 'Calculate' }))
    await screen.findByText('4')
    expect(fetchMock).toHaveBeenCalledWith(
      'http://localhost:8000/api/sqrt',
      expect.objectContaining({ body: JSON.stringify({ a: 16 }) }),
    )
  })

  it('shows an offline notice when the health check fails', async () => {
    mockFetch({}, false)
    render(<App />)
    await screen.findByText(/Backend offline/)
  })

  it('clears the inputs and the result', async () => {
    mockFetch({ '/api/add': { ok: true, body: { result: 5 } } })
    render(<App />)
    typeNumbers('2', '3')
    fireEvent.click(screen.getByRole('button', { name: 'Calculate' }))
    await screen.findByText('5')
    fireEvent.click(screen.getByRole('button', { name: 'Clear' }))
    expect(
      screen.getByLabelText('First number') as HTMLInputElement,
    ).toHaveValue(null)
    expect(screen.queryByText('5')).not.toBeInTheDocument()
  })
})
