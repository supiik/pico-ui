// Stránkovanie tabuliek (DataTable): veľkosti 10 / 50 / 100, zvolená veľkosť sa pamätá v prehliadači (spoločne pre všetky tabuľky).
export const PAGE_SIZES = [10, 50, 100] as const
const KEY = 'pageSize'

export function savedPageSize(fallback = 10): number {
  try {
    const n = Number(globalThis.localStorage?.getItem(KEY))
    return (PAGE_SIZES as readonly number[]).includes(n) ? n : fallback
  } catch {
    return fallback
  }
}
export function savePageSize(n: number): void {
  try {
    globalThis.localStorage?.setItem(KEY, String(n))
  } catch { /* súkromný režim – len pre túto stránku */ }
}

/** počet strán (aspoň 1) */
export const pageCount = (total: number, size: number) => Math.max(1, Math.ceil(total / size))
/** stránka v rozsahu 0 … počet-1 */
export const clampPage = (page: number, total: number, size: number) => Math.min(Math.max(0, page), pageCount(total, size) - 1)
/** riadky jednej strany */
export const pageSlice = <T>(rows: T[], page: number, size: number): T[] => rows.slice(page * size, page * size + size)
/** strana s prvým riadkom, ktorý spĺňa podmienku (napr. vybraný záznam), inak -1 */
export function pageOf<T>(rows: T[], size: number, match: (r: T) => boolean): number {
  const i = rows.findIndex(match)
  return i < 0 ? -1 : Math.floor(i / size)
}
