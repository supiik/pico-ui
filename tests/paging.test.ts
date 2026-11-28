import { describe, expect, it } from 'vitest'
import { clampPage, pageCount, pageOf, pageSlice, savedPageSize, savePageSize } from '../src/components/paging.ts'

describe('stránkovanie', () => {
  it('počty, orezanie a výrez', () => {
    expect(pageCount(0, 10)).toBe(1)
    expect(pageCount(57, 10)).toBe(6)
    expect(clampPage(9, 57, 10)).toBe(5)
    expect(clampPage(-1, 57, 10)).toBe(0)
    const rows = Array.from({ length: 57 }, (_, i) => i)
    expect(pageSlice(rows, 5, 10)).toEqual([50, 51, 52, 53, 54, 55, 56])
    expect(pageOf(rows, 10, (r) => r === 23)).toBe(2)
    expect(pageOf(rows, 10, () => false)).toBe(-1)
  })
  it('veľkosť strany len 10 / 50 / 100, inak predvolená', () => {
    const store = new Map<string, string>()
    ;(globalThis as { localStorage?: unknown }).localStorage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v) }
    expect(savedPageSize()).toBe(10)
    savePageSize(50)
    expect(savedPageSize()).toBe(50)
    store.set('pageSize', '7')
    expect(savedPageSize()).toBe(10)
  })
})
