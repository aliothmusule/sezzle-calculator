/**
 * The keypad: classic layout plus a utility row.
 *
 * Rows: `7 8 9 ÷`, `4 5 6 ×`, `1 2 3 −`, `0 . = +`; utility row:
 * `xʸ` (power), `√` (square root), `%` (percentage), `C`, `⌫`.
 * Presentational only — every key emits an event to the hook.
 */

import type { Operation } from '../types'

interface KeypadProps {
  onDigit: (digit: string) => void
  onOperator: (op: Operation) => void
  onEquals: () => void
  onClear: () => void
  onBackspace: () => void
  loading: boolean
}

const DIGIT_ROWS: string[][] = [
  ['7', '8', '9'],
  ['4', '5', '6'],
  ['1', '2', '3'],
]

const ROW_OPERATORS: { symbol: string; op: Operation; label: string }[] = [
  { symbol: '÷', op: 'divide', label: 'Divide' },
  { symbol: '×', op: 'multiply', label: 'Multiply' },
  { symbol: '−', op: 'subtract', label: 'Subtract' },
]

export function Keypad({
  onDigit,
  onOperator,
  onEquals,
  onClear,
  onBackspace,
  loading,
}: KeypadProps) {
  return (
    <div className="keypad">
      <div className="keypad-row keypad-utility" role="group" aria-label="Functions">
        <button
          type="button"
          className="key key-function"
          aria-label="Power"
          onClick={() => onOperator('power')}
        >
          xʸ
        </button>
        <button
          type="button"
          className="key key-function"
          aria-label="Square root"
          onClick={() => onOperator('sqrt')}
        >
          √
        </button>
        <button
          type="button"
          className="key key-function"
          aria-label="Percentage"
          onClick={() => onOperator('percentage')}
        >
          %
        </button>
        <button
          type="button"
          className="key key-danger"
          aria-label="Clear"
          onClick={onClear}
        >
          C
        </button>
        <button
          type="button"
          className="key key-function"
          aria-label="Backspace"
          onClick={onBackspace}
        >
          ⌫
        </button>
      </div>

      {DIGIT_ROWS.map((row, rowIndex) => (
        <div className="keypad-row" key={row.join('')} role="group">
          {row.map((digit) => (
            <button
              type="button"
              className="key key-digit"
              key={digit}
              onClick={() => onDigit(digit)}
            >
              {digit}
            </button>
          ))}
          <button
            type="button"
            className="key key-operator"
            aria-label={ROW_OPERATORS[rowIndex].label}
            onClick={() => onOperator(ROW_OPERATORS[rowIndex].op)}
          >
            {ROW_OPERATORS[rowIndex].symbol}
          </button>
        </div>
      ))}

      <div className="keypad-row" role="group">
        <button
          type="button"
          className="key key-digit"
          onClick={() => onDigit('0')}
        >
          0
        </button>
        <button
          type="button"
          className="key key-digit"
          aria-label="Decimal point"
          onClick={() => onDigit('.')}
        >
          .
        </button>
        <button
          type="button"
          className="key key-equals"
          aria-label="Equals"
          disabled={loading}
          onClick={onEquals}
        >
          {loading ? 'Calculating…' : '='}
        </button>
        <button
          type="button"
          className="key key-operator"
          aria-label="Add"
          onClick={() => onOperator('add')}
        >
          +
        </button>
      </div>
    </div>
  )
}
