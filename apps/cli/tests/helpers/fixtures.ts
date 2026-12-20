import type { Quote } from '../../src/api/types.ts'
import type { StockEntry } from '../../src/settings/schema.ts'
import type { StockListRow } from '../../src/stores/useStockListStore.ts'
import type { StockRemoveEntry } from '../../src/stores/useStockRemoveStore.ts'

export const quote = (overrides: Partial<Quote> = {}): Quote => ({
  code: 'sh600000',
  name: '浦发银行',
  current: 10,
  prevClose: 10,
  open: 10.1,
  high: 10.3,
  low: 9.95,
  change: 0.25,
  changePercent: 2.5,
  volume: 611_000,
  turnover: 55_000,
  turnoverRate: 1.2,
  amplitude: 3.5,
  marketCap: 2987.53,
  volumeRatio: 1.1,
  ...overrides,
})

export const quoteRow = (code: string, changePercent: number): StockListRow => ({
  kind: 'quote',
  code,
  quote: quote({ code, changePercent }),
})

export const missingRow = (code: string): StockListRow => ({ kind: 'missing', code })

export const rowCodes = (rows: StockListRow[]) => rows.map((row) => row.code)

export const stockEntry = (code: string): StockEntry => ({ code, addedAt: '2026-08-20T00:00:00.000Z' })

export const removeEntry = (code: string, name?: string): StockRemoveEntry => ({ code, name })
