// Clipboard helpers shared by CopyButton, CopyPasteField and DataTable.

/** Text of a table cell / value that can be copied; undefined when there is nothing sensible to copy. */
export function copyableText(value: unknown): string | undefined {
  if (typeof value === 'string') return value.trim() ? value : undefined
  if ((typeof value === 'number' && Number.isFinite(value)) || typeof value === 'bigint') return String(value)
  return undefined
}

/** Copy text to the clipboard (Clipboard API, falls back to execCommand on insecure origins). */
export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    if (typeof document === 'undefined') return false
    const prev = document.activeElement as HTMLElement | null
    const host = prev?.closest?.('[role="dialog"]') ?? document.body
    const ta = document.createElement('textarea')
    ta.value = text
    ta.setAttribute('readonly', '')
    ta.style.cssText = 'position:fixed;opacity:0;pointer-events:none'
    host.appendChild(ta)
    ta.select()
    try {
      return document.execCommand('copy')
    } catch {
      return false
    } finally {
      ta.remove()
      prev?.focus?.({ preventScroll: true })
    }
  }
}

/** Read text from the clipboard; undefined when denied or unsupported. */
export async function pasteText(): Promise<string | undefined> {
  try { return await navigator.clipboard.readText() } catch { return undefined }
}

/** Set the value of an input / textarea (respecting maxLength) so that v-model notices it. */
export function setFieldValue(el: HTMLInputElement | HTMLTextAreaElement, text: string): void {
  const next = typeof el.maxLength === 'number' && el.maxLength >= 0 ? text.slice(0, el.maxLength) : text
  const proto = typeof HTMLTextAreaElement !== 'undefined' && el instanceof HTMLTextAreaElement
    ? HTMLTextAreaElement.prototype
    : typeof HTMLInputElement !== 'undefined'
      ? HTMLInputElement.prototype
      : undefined
  const setter = proto ? Object.getOwnPropertyDescriptor(proto, 'value')?.set : undefined
  if (setter) setter.call(el, next)
  else el.value = next
  el.dispatchEvent(new Event('input', { bubbles: true }))
  el.dispatchEvent(new Event('change', { bubbles: true }))
}

let liveRegion: HTMLSpanElement | undefined
let liveTimer: ReturnType<typeof setTimeout> | undefined

/** Announce a status message (e.g. "Copied") via a single shared live region outside buttons. */
export function announceStatus(message: string): void {
  if (typeof document === 'undefined') return
  if (!liveRegion || !liveRegion.isConnected) {
    liveRegion = document.createElement('span')
    liveRegion.className = 'sr-only'
    liveRegion.setAttribute('role', 'status')
    liveRegion.setAttribute('aria-live', 'polite')
    document.body.appendChild(liveRegion)
  }
  liveRegion.textContent = ''
  clearTimeout(liveTimer)
  liveTimer = setTimeout(() => {
    if (liveRegion) liveRegion.textContent = message
  }, 10)
}
