import { describe, expect, it, vi } from 'vitest'
import { copyableText, copyText, pasteText, setFieldValue } from '../src/clipboard.ts'

describe('clipboard', () => {
  it('copyableText: only non-empty text and finite numbers', () => {
    expect(copyableText('abc')).toBe('abc')
    expect(copyableText(42)).toBe('42')
    expect(copyableText(0)).toBe('0')
    expect(copyableText(Number.NaN)).toBeUndefined()
    expect(copyableText(Number.POSITIVE_INFINITY)).toBeUndefined()
    expect(copyableText('  ')).toBeUndefined()
    expect(copyableText(null)).toBeUndefined()
    expect(copyableText({})).toBeUndefined()
  })
  it('copyText writes through the Clipboard API', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    vi.stubGlobal('navigator', { clipboard: { writeText, readText: vi.fn().mockResolvedValue('x') } })
    expect(await copyText('hello')).toBe(true)
    expect(writeText).toHaveBeenCalledWith('hello')
    expect(await pasteText()).toBe('x')
  })
  it('copyText returns false without document fallback; pasteText undefined when denied', async () => {
    vi.stubGlobal('navigator', { clipboard: { writeText: vi.fn().mockRejectedValue(new Error('no')), readText: vi.fn().mockRejectedValue(new Error('no')) } })
    expect(await copyText('a')).toBe(false)
    expect(await pasteText()).toBeUndefined()
  })
  it('setFieldValue respects maxLength and dispatches input and change events', () => {
    const events: string[] = []
    const el = {
      value: '',
      maxLength: 5,
      dispatchEvent: (e: Event) => { events.push(e.type); return true },
    } as unknown as HTMLInputElement
    setFieldValue(el, '123456789')
    expect(el.value).toBe('12345')
    expect(events).toEqual(['input', 'change'])
  })
})
