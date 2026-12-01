/** Tests for the display formatting utilities. */

import { describe, it, expect } from 'vitest'

import { formatDecimal, sumDecimals, sumDecimalsExact } from './format'

describe('formatDecimal', () => {
  it('strips trailing zeros', () => {
    expect(formatDecimal('0.3000000000')).toBe('0.3')
    expect(formatDecimal('30.00')).toBe('30')
    expect(formatDecimal('2.500')).toBe('2.5')
  })

  it('groups large numbers in thousands', () => {
    expect(formatDecimal('1234567.891')).toBe('1,234,567.891')
    expect(formatDecimal('1000000')).toBe('1,000,000')
    expect(formatDecimal('123')).toBe('123')
  })

  it('caps the fraction at 10 decimal places, ROUND_HALF_UP', () => {
    expect(formatDecimal('0.123456789012')).toBe('0.123456789')
    expect(formatDecimal('0.12345678995')).toBe('0.12345679')
    expect(formatDecimal('0.00000000005')).toBe('0.0000000001')
  })

  it('carries a round-up across the decimal point', () => {
    expect(formatDecimal('9.99999999995')).toBe('10')
    expect(formatDecimal('99.99999999999')).toBe('100')
  })

  it('never shows negative zero', () => {
    expect(formatDecimal('-0.00')).toBe('0')
    expect(formatDecimal('-0')).toBe('0')
  })

  it('drops a leading plus sign', () => {
    expect(formatDecimal('+12.50')).toBe('12.5')
  })

  it('quantizes exact long fractions to 10 places for display', () => {
    // The stored value stays 28 digits; only the display is quantized.
    expect(formatDecimal('0.3333333333333333333333333333')).toBe('0.3333333333')
    expect(formatDecimal('1.414213562373095048801688724')).toBe('1.4142135624')
  })

  it('returns empty and scientific-notation values unchanged', () => {
    expect(formatDecimal('')).toBe('')
    expect(formatDecimal('1E+3')).toBe('1E+3')
  })
})

describe('sumDecimals', () => {
  it('sums exactly, without float error', () => {
    expect(sumDecimals(['0.1', '0.2'])).toBe('0.3')
    expect(sumDecimals(['1.5', '2.25'])).toBe('3.75')
  })

  it('handles negatives and an empty list', () => {
    expect(sumDecimals(['-5', '3'])).toBe('-2')
    expect(sumDecimals([])).toBe('0')
  })

  it('formats the total like any other display value', () => {
    expect(sumDecimals(['1234567.89', '0.11'])).toBe('1,234,568')
  })
})

describe('sumDecimalsExact', () => {
  it('returns the raw sum without grouping or rounding', () => {
    expect(sumDecimalsExact(['0.1', '0.2'])).toBe('0.3')
    expect(sumDecimalsExact(['1234567.89', '0.11'])).toBe('1234568')
    expect(sumDecimalsExact(['1234.56', '0.04'])).toBe('1234.6')
  })

  it('keeps the full exact fraction', () => {
    expect(
      sumDecimalsExact([
        '0.3333333333333333333333333333',
        '0.6666666666666666666666666667',
      ]),
    ).toBe('1')
    expect(sumDecimalsExact(['1.5', '2.25'])).toBe('3.75')
  })

  it('handles negatives and an empty list', () => {
    expect(sumDecimalsExact(['-5', '3'])).toBe('-2')
    expect(sumDecimalsExact([])).toBe('0')
  })
})
