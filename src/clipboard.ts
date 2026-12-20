// Clipboard helpers shared by CopyButton, CopyPasteField and DataTable.

/** Text of a table cell / value that can be copied; undefined when there is nothing sensible to copy. */
export function copyableText(value: unknown): string | undefined {
  if (typeof value === 'string') return value.trim() ? value : undefined
  if (typeof value === 'number' || typeof value === 'bigint') return String(value)
  return undefined
}

/** Copy text to the clipboard (Clipboard API, falls back to execCommand on insecure origins). */
export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    if (typeof document === 'undefined') return false
    const ta = document.createElement('textarea')
    ta.value = text
    ta.setAttribute('readonly', '')
    ta.style.cssText = 'position:fixed;opacity:0;pointer-events:none'
    document.body.appendChild(ta)
    ta.select()
    try { return document.execCommand('copy') } catch { return false } finally { ta.remove() }
  }
}

/** Read text from the clipboard; undefined when denied or unsupported. */
export async function pasteText(): Promise<string | undefined> {
  try { return await navigator.clipboard.readText() } catch { return undefined }
}

/** Set the value of an input / textarea so that v-model (and any other listener) notices it. */
export function setFieldValue(el: HTMLInputElement | HTMLTextAreaElement, text: string): void {
  const proto = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype
  Object.getOwnPropertyDescriptor(proto, 'value')?.set?.call(el, text)
  el.dispatchEvent(new Event('input', { bubbles: true }))
  el.dispatchEvent(new Event('change', { bubbles: true }))
}
