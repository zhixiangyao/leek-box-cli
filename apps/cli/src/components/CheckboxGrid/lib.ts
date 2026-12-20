import type { CursorDirection } from '../../lib/keys.ts'

export function toGridRows<T>(items: readonly T[], columns: number): T[][] {
  const rows: T[][] = []
  for (let index = 0; index < items.length; index += columns) {
    rows.push(items.slice(index, index + columns))
  }
  return rows
}

export const clampCursor = (cursor: number, total: number) =>
  total <= 0 ? 0 : Math.min(Math.max(cursor, 0), total - 1)

export function nextCursor(cursor: number, total: number, direction: CursorDirection, columns: number): number {
  if (total <= 0) return 0
  const clamped = clampCursor(cursor, total)
  const column = clamped % columns
  if (direction === 'left') return column > 0 ? clamped - 1 : clamped
  if (direction === 'right') return column < columns - 1 && clamped + 1 < total ? clamped + 1 : clamped
  if (direction === 'up') return clamped - columns >= 0 ? clamped - columns : clamped
  return clamped + columns < total ? clamped + columns : clamped
}

export function scrollForCursor(
  cursor: number,
  totalRows: number,
  scrollOffset: number,
  visibleRows: number,
  columns: number,
): number {
  const maxOffset = Math.max(0, totalRows - visibleRows)
  const cursorRow = Math.floor(Math.max(cursor, 0) / columns)
  let next = Math.min(Math.max(scrollOffset, 0), maxOffset)
  if (cursorRow < next) next = cursorRow
  else if (cursorRow >= next + visibleRows) next = cursorRow - visibleRows + 1
  return Math.min(Math.max(next, 0), maxOffset)
}

export function rowWindow(
  totalRows: number,
  scrollOffset: number,
  visibleRows: number,
): { start: number; end: number } {
  if (totalRows <= visibleRows) return { start: 0, end: totalRows }
  const maxStart = totalRows - visibleRows
  const start = Math.min(Math.max(scrollOffset, 0), maxStart)
  return { start, end: start + visibleRows }
}

const MIN_CELL_WIDTH = 24

const MIN_COLUMN_COUNT = 2

const MAX_COLUMN_COUNT = 8

export function gridColumnCount(contentWidth: number, columnGap: number): number {
  const count = Math.floor((contentWidth + columnGap) / (MIN_CELL_WIDTH + columnGap))
  return Math.min(Math.max(count, MIN_COLUMN_COUNT), MAX_COLUMN_COUNT)
}
