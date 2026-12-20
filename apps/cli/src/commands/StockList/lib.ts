import type { StockListRow, StockListStep } from '../../stores/useStockListStore.ts'

export const visibleWindow = (total: number, scrollOffset: number, visible: number): { start: number; end: number } => {
  if (total <= visible) return { start: 0, end: total }
  const maxStart = total - visible
  const start = Math.min(Math.max(scrollOffset, 0), maxStart)
  return { start, end: start + visible }
}

export type StockListSortMode = 'default' | 'desc' | 'asc'

export const SORT_MODE_CYCLE: Record<StockListSortMode, StockListSortMode> = {
  default: 'desc',
  desc: 'asc',
  asc: 'default',
}

export const sortedRows = (rows: StockListRow[], sortMode: StockListSortMode): StockListRow[] => {
  if (sortMode === 'default') return rows
  const quotes = rows.filter((row): row is Extract<StockListRow, { kind: 'quote' }> => row.kind === 'quote')
  const missing = rows.filter((row) => row.kind === 'missing')
  const direction = sortMode === 'desc' ? -1 : 1
  quotes.sort((left, right) => direction * (left.quote.changePercent - right.quote.changePercent))
  return [...quotes, ...missing]
}

export const displayedRows = (step: StockListStep, sortMode: StockListSortMode): StockListRow[] =>
  step.type === 'table' ? sortedRows(step.rows, sortMode) : []

export const clampSelection = (index: number, rowCount: number) => Math.min(Math.max(index, 0), rowCount - 1)

export const rowIndex = (rows: StockListRow[], code: string | undefined) => {
  if (!code) return 0
  const index = rows.findIndex((row) => row.code === code)
  return index < 0 ? 0 : index
}

export const scrollOffsetToReveal = (index: number, rowCount: number, scrollOffset: number, visible: number) => {
  const maxOffset = Math.max(0, rowCount - visible)
  if (index < scrollOffset) return index
  if (index >= scrollOffset + visible) return Math.min(index - visible + 1, maxOffset)
  return Math.min(scrollOffset, maxOffset)
}
