import { Display } from './components/Display'
import { Keypad } from './components/Keypad'
import { StatusPill } from './components/StatusPill'
import { Tape } from './components/Tape'
import { useCalculator } from './hooks/useCalculator'
import './App.css'

export default function App() {
  const calc = useCalculator()

  return (
    <div className="app">
      <header className="app-header">
        <div>
          <h1>Sezzle Calculator</h1>
          <p className="app-subtitle">
            Exact decimal arithmetic, with a paper tape.
          </p>
        </div>
        <StatusPill online={calc.online} />
      </header>

      <main className="layout">
        <section className="calculator-card" aria-label="Calculator">
          <Display
            expression={calc.expression}
            value={calc.displayValue}
            error={calc.error}
          />
          <Keypad
            onDigit={calc.inputDigit}
            onOperator={calc.inputOperator}
            onEquals={calc.equals}
            onClear={calc.clear}
            onBackspace={calc.backspace}
            loading={calc.loading}
          />
        </section>

        <Tape
          entries={calc.history}
          unavailable={calc.historyError}
          onReuse={calc.reuseResult}
          onRecall={calc.recallEntry}
          onClear={calc.clearHistory}
        />
      </main>

      <footer className="app-footer">
        <p>
          Backend: FastAPI + Decimal · History saved as JSONL · Results are
          exact — 0.1 + 0.2 = 0.3
        </p>
      </footer>
    </div>
  )
}
