import { useEffect, useState } from 'react'
import { calculate, checkHealth, type Operation } from './api'

interface OperationOption {
  id: Operation
  label: string
  symbol: string
  needsSecond: boolean
  hint: string
}

const OPERATIONS: OperationOption[] = [
  { id: 'add', label: 'Add', symbol: '+', needsSecond: true, hint: 'a + b' },
  { id: 'subtract', label: 'Subtract', symbol: '−', needsSecond: true, hint: 'a − b' },
  { id: 'multiply', label: 'Multiply', symbol: '×', needsSecond: true, hint: 'a × b' },
  { id: 'divide', label: 'Divide', symbol: '÷', needsSecond: true, hint: 'a ÷ b' },
  { id: 'power', label: 'Power', symbol: 'xʸ', needsSecond: true, hint: 'a to the power of b' },
  { id: 'sqrt', label: 'Square root', symbol: '√', needsSecond: false, hint: '√a (uses only the first number)' },
  { id: 'percentage', label: 'Percentage', symbol: '%', needsSecond: true, hint: 'b% of a (e.g. 15% of 200 = 30)' },
]

export default function App() {
  const [a, setA] = useState('')
  const [b, setB] = useState('')
  const [operation, setOperation] = useState<Operation>('add')
  const [result, setResult] = useState<number | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [backendOnline, setBackendOnline] = useState<boolean | null>(null)

  useEffect(() => {
    checkHealth().then(setBackendOnline)
  }, [])

  const selected = OPERATIONS.find((op) => op.id === operation)!

  function selectOperation(id: Operation) {
    setOperation(id)
    setResult(null)
    setError(null)
  }

  async function handleCalculate() {
    setError(null)
    setResult(null)

    const first = Number(a)
    if (a.trim() === '' || Number.isNaN(first)) {
      setError('Please enter a valid number in the first field.')
      return
    }
    let second: number | undefined
    if (selected.needsSecond) {
      second = Number(b)
      if (b.trim() === '' || Number.isNaN(second)) {
        setError('Please enter a valid number in the second field.')
        return
      }
    }

    setLoading(true)
    try {
      const value = await calculate(operation, first, second)
      setResult(value)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.')
    } finally {
      setLoading(false)
    }
  }

  function handleClear() {
    setA('')
    setB('')
    setResult(null)
    setError(null)
  }

  return (
    <main className="calculator">
      <h1>Calculator</h1>
      <p className="status" data-testid="backend-status">
        {backendOnline === null
          ? 'Checking backend…'
          : backendOnline
            ? '● Backend connected'
            : '● Backend offline — start the API (see README) to calculate'}
      </p>

      <div className="field">
        <label htmlFor="input-a">First number</label>
        <input
          id="input-a"
          type="number"
          inputMode="decimal"
          value={a}
          onChange={(e) => setA(e.target.value)}
          placeholder="e.g. 12"
        />
      </div>

      <div className="field">
        <label htmlFor="input-b">Second number</label>
        <input
          id="input-b"
          type="number"
          inputMode="decimal"
          value={b}
          onChange={(e) => setB(e.target.value)}
          placeholder="e.g. 3"
          disabled={!selected.needsSecond}
        />
      </div>

      <fieldset className="operations">
        <legend>Operation — {selected.hint}</legend>
        <div className="operation-grid">
          {OPERATIONS.map((op) => (
            <button
              key={op.id}
              type="button"
              className={op.id === operation ? 'selected' : ''}
              aria-pressed={op.id === operation}
              onClick={() => selectOperation(op.id)}
            >
              <span className="symbol">{op.symbol}</span>
              <span className="op-label">{op.label}</span>
            </button>
          ))}
        </div>
      </fieldset>

      <div className="actions">
        <button type="button" onClick={handleCalculate} disabled={loading}>
          {loading ? 'Calculating…' : 'Calculate'}
        </button>
        <button type="button" onClick={handleClear} className="secondary">
          Clear
        </button>
      </div>

      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      {result !== null && !error && (
        <p className="result" aria-live="polite">
          Result: <strong>{result}</strong>
        </p>
      )}

      <p className="footnote">
        Every calculation runs on the FastAPI backend — this page only sends the
        numbers and shows the answer.
      </p>
    </main>
  )
}
