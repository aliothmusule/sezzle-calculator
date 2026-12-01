/** Tests for the clipboard copy helper (API path + legacy fallback). */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

import { copyText } from './clipboard'

describe('copyText', () => {
  const originalClipboard = navigator.clipboard
  const originalExecCommand = document.execCommand

  beforeEach(() => {
    vi.restoreAllMocks()
  })

  afterEach(() => {
    Object.defineProperty(navigator, 'clipboard', {
      value: originalClipboard,
      configurable: true,
    })
    document.execCommand = originalExecCommand
  })

  it('uses the Clipboard API when available', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true,
    })
    await expect(copyText('1234.6')).resolves.toBe(true)
    expect(writeText).toHaveBeenCalledWith('1234.6')
  })

  it('falls back to execCommand when the Clipboard API is missing', async () => {
    Object.defineProperty(navigator, 'clipboard', {
      value: undefined,
      configurable: true,
    })
    document.execCommand = vi.fn(() => true)
    await expect(copyText('1234.6')).resolves.toBe(true)
    expect(document.execCommand).toHaveBeenCalledWith('copy')
    // The helper textarea is removed again.
    expect(document.querySelector('textarea')).toBeNull()
  })

  it('falls back to execCommand when the Clipboard API rejects', async () => {
    const writeText = vi.fn().mockRejectedValue(new Error('denied'))
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true,
    })
    document.execCommand = vi.fn(() => true)
    await expect(copyText('1234.6')).resolves.toBe(true)
    expect(document.execCommand).toHaveBeenCalledWith('copy')
  })

  it('returns false when both paths fail', async () => {
    Object.defineProperty(navigator, 'clipboard', {
      value: undefined,
      configurable: true,
    })
    document.execCommand = vi.fn(() => false)
    await expect(copyText('1234.6')).resolves.toBe(false)
  })

  it('returns false when the legacy path throws', async () => {
    Object.defineProperty(navigator, 'clipboard', {
      value: undefined,
      configurable: true,
    })
    vi.spyOn(document, 'createElement').mockImplementation(() => {
      throw new Error('no DOM')
    })
    await expect(copyText('1234.6')).resolves.toBe(false)
  })
})
