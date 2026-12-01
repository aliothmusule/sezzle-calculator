/**
 * Display-only formatting of Decimal strings.
 *
 * Everything here works on strings — never on `Number` — so a 302-digit
 * integer or a 28-digit fraction is never rounded by binary floats.
 * Stored values stay exact; only what the screen shows is quantized.
 */

/** Add 1 to a string of decimal digits (`"999"` → `"1000"`). */
function addOne(digits: string): string {
  let result = ''
  let carry = 1
  for (let i = digits.length - 1; i >= 0; i--) {
    const d = Number(digits[i]) + carry
    if (d === 10) {
      result = '0' + result
      carry = 1
    } else {
      result = String(d) + result
      carry = 0
    }
  }
  if (carry === 1) result = '1' + result
  return result
}

/** Group an integer part in thousands: `"1234567"` → `"1,234,567"`. */
function groupThousands(intPart: string): string {
  return intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',')
}

/**
 * Format a Decimal string for display: at most 10 decimal places with
 * ROUND_HALF_UP, trailing zeros stripped, thousands grouping on the
 * integer part.
 *
 * - `"0.3000000000"` → `"0.3"`
 * - `"1234567.891"` → `"1,234,567.891"`
 * - `"9.99999999995"` → `"10"` (rounds up across the decimal point)
 * - `"0.00000000005"` → `"0.0000000001"`
 * - `"30.00"` → `"30"`, `"-0.00"` → `"0"`
 *
 * Values in scientific notation (which the backend never sends) are
 * returned unchanged.
 */
export function formatDecimal(value: string): string {
  const trimmed = value.trim()
  if (trimmed === '' || /[eE]/.test(trimmed)) return trimmed

  let sign = ''
  let rest = trimmed
  if (rest.startsWith('-')) {
    sign = '-'
    rest = rest.slice(1)
  } else if (rest.startsWith('+')) {
    rest = rest.slice(1)
  }

  const [intRaw = '0', fracRaw = ''] = rest.split('.')
  let intPart = intRaw === '' ? '0' : intRaw
  let fracPart = fracRaw

  // Quantize the fraction to 10 places, ROUND_HALF_UP.
  if (fracPart.length > 10) {
    const keep = fracPart.slice(0, 10)
    const nextDigit = fracPart[10]
    if (nextDigit >= '5') {
      const rounded = addOne(keep)
      if (rounded.length > 10) {
        // 0.999…9 rounded up: the carry goes into the integer part.
        intPart = addOne(intPart)
        fracPart = '0000000000'
      } else {
        fracPart = rounded
      }
    } else {
      fracPart = keep
    }
  }

  // Strip trailing zeros; drop the decimal point when nothing is left.
  fracPart = fracPart.replace(/0+$/, '')
  const grouped = groupThousands(intPart)
  const rendered = fracPart === '' ? grouped : `${grouped}.${fracPart}`

  // Never show "-0".
  if (rendered === '0') return '0'
  return sign + rendered
}

/**
 * Sum Decimal strings exactly (BigInt coefficients, no floats) and
 * return the raw Decimal string — no thousands grouping, no rounding.
 * Used when the exact value matters (e.g. copying the running total).
 * Values in scientific notation are ignored (the backend never sends
 * them). Returns `"0"` for an empty list.
 */
export function sumDecimalsExact(values: string[]): string {
  let scale = 0
  const parsed: { coefficient: bigint; scale: number }[] = []

  for (const raw of values) {
    const trimmed = raw.trim()
    if (trimmed === '' || /[eE]/.test(trimmed)) continue
    const negative = trimmed.startsWith('-')
    const unsigned = trimmed.replace(/^[-+]/, '')
    const [intPart = '0', fracPart = ''] = unsigned.split('.')
    scale = Math.max(scale, fracPart.length)
    const coefficient = BigInt(intPart + fracPart)
    parsed.push({
      coefficient: negative ? -coefficient : coefficient,
      scale: fracPart.length,
    })
  }

  let total = 0n
  for (const { coefficient, scale: itemScale } of parsed) {
    total += coefficient * 10n ** BigInt(scale - itemScale)
  }

  if (total === 0n) return '0'
  const negative = total < 0n
  const digits = (negative ? -total : total).toString().padStart(scale + 1, '0')
  const intPart = digits.slice(0, digits.length - scale) || '0'
  // Trailing zeros are dropped (backend normalization), but the value
  // is otherwise untouched: no grouping, no decimal cap.
  const fracPart =
    scale === 0 ? '' : digits.slice(digits.length - scale).replace(/0+$/, '')
  return `${negative ? '-' : ''}${intPart}${fracPart === '' ? '' : '.' + fracPart}`
}

/**
 * Sum Decimal strings exactly (BigInt coefficients, no floats) and
 * format the result with `formatDecimal`. Used for the tape's running
 * total. Values in scientific notation are ignored (the backend never
 * sends them).
 */
export function sumDecimals(values: string[]): string {
  return formatDecimal(sumDecimalsExact(values))
}
