<script setup lang="ts" generic="T">
// Tabuľka dát: stĺpce, riadky, načítanie (spinner), prázdny stav, zebra (z ui/table).
// Vlastné zobrazenie bunky cez slot #cell-<kľúč>="{ row, value }", akcie riadku cez slot #actions="{ row }".
// S @refresh má tabuľka vpravo hore tlačidlo Obnoviť (pri načítaní sa točí, riadky ostanú); vedľa neho slot #toolbar.
// Klikateľný riadok (ruka ako v orgasme): `row-href` = odkaz na detail záznamu, alebo @row-click (napr. otvorenie formulára).
// Klik na tlačidlo či odkaz v riadku sa neprekladá na klik riadku; Ctrl/⌘/stredné tlačidlo otvorí odkaz na novej karte;
// riadok je dosiahnuteľný klávesnicou (Tab, Enter).
// Kopírovanie (UI štandard): vľavo od hodnoty každej bunky je tlačidlo Kopírovať (hodnota bunky; `copy: false` v stĺpci ho vypne, `copy: (row) => text` ho prispôsobí).
// Stránkovanie: 10 / 50 / 100 riadkov (paging.ts, voľba sa pamätá); pod tabuľkou len ak je riadkov viac ako najmenšia strana.
// Vybraný riadok (selected) sa pri zmene dát ukáže na svojej strane. `:paginate="false"` = všetky riadky naraz.
import { computed, ref, watch } from 'vue'
import type { HTMLAttributes } from 'vue'
import { cn } from '../utils.ts'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../ui/table'
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, RefreshCw } from '@lucide/vue'
import { NativeSelect, NativeSelectOption } from '../ui/native-select'
import { clampPage, PAGE_SIZES, pageCount, pageOf, pageSlice, savedPageSize, savePageSize } from './paging.ts'
import { Button } from '../ui/button'
import Spinner from './Spinner.vue'
import { pt } from '../messages.ts'
import CopyButton from './CopyButton.vue'
import { copyableText } from '../clipboard.ts'

export interface Column {
  /** kľúč v riadku (alebo len názov slotu) */
  key: string
  label: string
  align?: 'left' | 'right'
  /** triedy bunky aj hlavičky */
  class?: HTMLAttributes['class']
  /** prvý stĺpec ako hlavička riadku (pre čítačku obrazovky) */
  rowHeader?: boolean
  /** copy button left of the value (UI standard): default = cell value if it is text/number; `false` = none; function = custom text */
  copy?: false | ((row: any) => string | undefined)
}

const props = withDefaults(defineProps<{
  columns: Column[]
  rows: T[]
  rowKey: (row: T) => string | number
  loading?: boolean
  loadingLabel?: string
  empty?: string
  /** popis tabuľky pre čítačku obrazovky (vizuálne skrytý) */
  caption?: string
  /** riadok označený ako vybraný */
  selected?: (row: T) => boolean
  class?: HTMLAttributes['class']
  /** obnovenie dát – zobrazí tlačidlo Obnoviť (v šablóne ako @refresh) */
  onRefresh?: () => unknown
  /** odkaz na detail záznamu – celý riadok je klikateľný */
  rowHref?: (row: T) => string | undefined
  /** klik na riadok (v šablóne ako @row-click), ak nie je odkaz */
  onRowClick?: (row: T) => unknown
  /** stránkovanie (predvolene zapnuté) */
  paginate?: boolean
}>(), { loading: false, paginate: true })

defineSlots<Record<`cell-${string}`, (p: { row: T; value: unknown }) => unknown> & {
  actions?: (p: { row: T }) => unknown
  empty?: () => unknown
  toolbar?: () => unknown
}>()

const size = ref(savedPageSize())
const page = ref(0)
const pages = computed(() => pageCount(props.rows.length, size.value))
const paged = computed(() => props.paginate)
const visible = computed(() => (paged.value ? pageSlice(props.rows, page.value, size.value) : props.rows))
const showPager = computed(() => paged.value && props.rows.length > PAGE_SIZES[0])
const from = computed(() => (props.rows.length ? page.value * size.value + 1 : 0))
const to = computed(() => Math.min(props.rows.length, (page.value + 1) * size.value))
// nové dáta (obnovenie, filter): ostať na strane, ak existuje; vybraný záznam ukázať na jeho strane
watch(() => props.rows, (rows) => {
  const sel = props.selected ? pageOf(rows, size.value, props.selected) : -1
  page.value = sel >= 0 ? sel : clampPage(page.value, rows.length, size.value)
})
function setSize(n: number) {
  const first = page.value * size.value
  size.value = n
  savePageSize(n)
  page.value = clampPage(Math.floor(first / n), props.rows.length, n)
}
const go = (p: number) => { page.value = clampPage(p, props.rows.length, size.value) }

const value = (row: T, key: string) => (row as Record<string, unknown>)[key]
const copyOf = (c: Column, row: T) => (c.copy === false ? undefined : c.copy ? copyableText(c.copy(row)) : copyableText(value(row, c.key)))
const align = (c: Column) => (c.align === 'right' ? 'text-right' : '')

const clickable = (row: T) => !!(props.rowHref?.(row) || props.onRowClick)
// prvky, ktoré majú vlastnú akciu – klik na ne neotvára riadok
const INTERACTIVE = 'a, button, input, select, textarea, label, [role="button"], [role="checkbox"], [contenteditable]'
function activate(row: T, e: MouseEvent | KeyboardEvent) {
  const target = e.target as HTMLElement | null
  if (target?.closest(INTERACTIVE) && target.closest('tr') === e.currentTarget) return
  if (window.getSelection()?.toString()) return // označovanie textu nie je klik
  const href = props.rowHref?.(row)
  if (href) {
    const newTab = 'button' in e && (e.button === 1 || e.ctrlKey || e.metaKey)
    if (newTab) window.open(href, '_blank', 'noopener')
    else window.location.assign(href)
  } else props.onRowClick?.(row)
}
</script>

<template>
  <div v-if="onRefresh || $slots.toolbar" class="flex flex-wrap items-center justify-end gap-2 pb-2">
    <slot name="toolbar" />
    <Button v-if="onRefresh" type="button" variant="outline" size="sm" :disabled="loading" :aria-label="caption ? pt('refreshOf', { what: caption }) : pt('refresh')" @click="onRefresh()">
      <RefreshCw aria-hidden="true" :class="loading && 'animate-spin motion-reduce:animate-none'" />{{ pt('refresh') }}
    </Button>
    <span v-if="loading && rows.length" class="sr-only" role="status">{{ loadingLabel ?? pt('loading') }}</span>
  </div>
  <Table :class="props.class" :aria-busy="loading">
    <caption v-if="caption" class="sr-only">{{ caption }}</caption>
    <TableHeader>
      <TableRow>
        <TableHead v-for="c in columns" :key="c.key" :class="cn(align(c), c.class)">{{ c.label }}</TableHead>
        <TableHead v-if="$slots.actions"><span class="sr-only">{{ pt('actions') }}</span></TableHead>
      </TableRow>
    </TableHeader>
    <TableBody>
      <TableRow v-if="loading && !rows.length">
        <TableCell :colspan="columns.length + ($slots.actions ? 1 : 0)"><Spinner :label="loadingLabel ?? pt('loading')" /></TableCell>
      </TableRow>
      <TableRow v-else-if="!rows.length">
        <TableCell :colspan="columns.length + ($slots.actions ? 1 : 0)" class="text-muted-foreground">
          <slot name="empty">{{ empty ?? pt('noRows') }}</slot>
        </TableCell>
      </TableRow>
      <TableRow v-for="row in visible" :key="rowKey(row)" :data-state="selected?.(row) ? 'selected' : undefined"
        :tabindex="clickable(row) ? 0 : undefined"
        :class="clickable(row) && 'cursor-pointer focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring'"
        @click="clickable(row) && activate(row, $event)" @auxclick="clickable(row) && $event.button === 1 && activate(row, $event)"
        @keydown.enter.self="clickable(row) && activate(row, $event)">
        <template v-for="c in columns" :key="c.key">
          <component :is="c.rowHeader ? TableHead : TableCell" :scope="c.rowHeader ? 'row' : undefined" :class="cn(align(c), c.rowHeader && 'font-medium text-foreground', c.class)">
            <span v-if="copyOf(c, row) !== undefined" class="flex items-start gap-1" :class="c.align === 'right' && 'justify-end'">
              <CopyButton :value="copyOf(c, row)!" :what="c.label" class="-ml-1.5 mt-px" />
              <span class="min-w-0"><slot :name="`cell-${c.key}`" :row="row" :value="value(row, c.key)">{{ value(row, c.key) ?? '—' }}</slot></span>
            </span>
            <slot v-else :name="`cell-${c.key}`" :row="row" :value="value(row, c.key)">{{ value(row, c.key) ?? '—' }}</slot>
          </component>
        </template>
        <TableCell v-if="$slots.actions" class="text-right whitespace-nowrap"><slot name="actions" :row="row" /></TableCell>
      </TableRow>
    </TableBody>
  </Table>
  <nav v-if="showPager" class="flex flex-wrap items-center justify-end gap-x-4 gap-y-2 pt-3 text-sm" :aria-label="caption ? pt('pageOf', { page: page + 1, pages }) + ' – ' + caption : pt('pageOf', { page: page + 1, pages })">
    <label class="flex items-center gap-2 text-muted-foreground">
      {{ pt('rowsPerPage') }}
      <NativeSelect :model-value="String(size)" class="h-8 w-auto" @update:model-value="setSize(Number($event))">
        <NativeSelectOption v-for="n in PAGE_SIZES" :key="n" :value="String(n)">{{ n }}</NativeSelectOption>
      </NativeSelect>
    </label>
    <span class="tabular-nums text-muted-foreground" aria-live="polite">{{ pt('pageRange', { from, to, total: rows.length }) }}</span>
    <span class="flex items-center gap-1">
      <Button type="button" variant="outline" size="icon" class="size-8" :disabled="page === 0" :aria-label="pt('firstPage')" @click="go(0)"><ChevronsLeft aria-hidden="true" /></Button>
      <Button type="button" variant="outline" size="icon" class="size-8" :disabled="page === 0" :aria-label="pt('prevPage')" @click="go(page - 1)"><ChevronLeft aria-hidden="true" /></Button>
      <Button type="button" variant="outline" size="icon" class="size-8" :disabled="page >= pages - 1" :aria-label="pt('nextPage')" @click="go(page + 1)"><ChevronRight aria-hidden="true" /></Button>
      <Button type="button" variant="outline" size="icon" class="size-8" :disabled="page >= pages - 1" :aria-label="pt('lastPage')" @click="go(pages - 1)"><ChevronsRight aria-hidden="true" /></Button>
    </span>
  </nav>
</template>
