/**
 * Copy text to the clipboard.
 *
 * Prefers the async Clipboard API (`navigator.clipboard.writeText`);
 * falls back to the legacy `document.execCommand('copy')` path for
 * browsers (or insecure contexts) without it. Returns `true` only
 * when the text was actually copied, so callers can show feedback
 * only on success. Never throws.
 */
export async function copyText(text: string): Promise<boolean> {
  try {
    if (
      typeof navigator !== 'undefined' &&
      navigator.clipboard &&
      typeof navigator.clipboard.writeText === 'function'
    ) {
      await navigator.clipboard.writeText(text)
      return true
    }
  } catch {
    // Fall through to the legacy path below.
  }
  return legacyCopy(text)
}

/** Legacy copy: hidden textarea + `document.execCommand('copy')`. */
function legacyCopy(text: string): boolean {
  try {
    const textarea = document.createElement('textarea')
    textarea.value = text
    textarea.setAttribute('readonly', '')
    textarea.style.position = 'fixed'
    textarea.style.opacity = '0'
    document.body.appendChild(textarea)
    textarea.select()
    const copied = document.execCommand('copy')
    document.body.removeChild(textarea)
    return copied
  } catch {
    return false
  }
}
