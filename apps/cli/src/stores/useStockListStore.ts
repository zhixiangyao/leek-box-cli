import { create } from 'zustand'

import type { Quote } from '../api/types.ts'
import type { StockEntry } from '../settings/schema.ts'
import { fetchQuotes } from '../api/index.ts'
import { errorMessage } from '../lib/error.ts'
import { loadStocks } from '../settings/file.ts'

export type StockListRow = { kind: 'quote'; code: string; quote: Quote } | { kind: 'missing'; code: string }

export type StockListStep =
  | { type: 'loading' }
  | { type: 'empty' }
  | { type: 'error'; message: string }
  | { type: 'table'; rows: StockListRow[]; errorLine?: string }

type StockListState = {
  step: StockListStep
  refreshQuotes: (signal?: AbortSignal) => Promise<void>
  reset: () => void
}

export type StockListDependencies = {
  fetchQuotes: typeof fetchQuotes
  loadStocks: typeof loadStocks
}

const defaultDependencies: StockListDependencies = { fetchQuotes, loadStocks }

const quotesEqual = (left: Quote, right: Quote) =>
  left.code === right.code &&
  left.name === right.name &&
  left.current === right.current &&
  left.prevClose === right.prevClose &&
  left.open === right.open &&
  left.high === right.high &&
  left.low === right.low &&
  left.change === right.change &&
  left.changePercent === right.changePercent &&
  left.volume === right.volume &&
  left.turnover === right.turnover &&
  left.turnoverRate === right.turnoverRate &&
  left.amplitude === right.amplitude &&
  left.marketCap === right.marketCap &&
  left.volumeRatio === right.volumeRatio

const quoteRowsByCode = (rows: StockListRow[]): Map<string, Quote> =>
  new Map(
    rows
      .filter((row): row is Extract<StockListRow, { kind: 'quote' }> => row.kind === 'quote')
      .map((row) => [row.code, row.quote]),
  )

const rowsForQuotes = (entries: StockEntry[], quotes: ReadonlyMap<string, Quote>): StockListRow[] =>
  entries.map<StockListRow>((entry) => {
    const quote = quotes.get(entry.code)
    return quote ? { kind: 'quote', code: entry.code, quote } : { kind: 'missing', code: entry.code }
  })

export function createStockListStore(dependencies: StockListDependencies = defaultDependencies) {
  let generation = 0
  const isStale = (value: number) => value !== generation

  return create<StockListState>()((set) => ({
    step: { type: 'loading' },
    refreshQuotes: async (signal?: AbortSignal) => {
      const currentGeneration = ++generation
      let loadedEntries: StockEntry[] | undefined
      try {
        const entries = await dependencies.loadStocks()
        loadedEntries = entries
        if (isStale(currentGeneration) || signal?.aborted) return
        if (entries.length === 0) {
          set({ step: { type: 'empty' } })
          return
        }
        const fetchedQuotes = await dependencies.fetchQuotes(
          entries.map((entry) => entry.code),
          signal,
        )
        if (isStale(currentGeneration) || signal?.aborted) return

        set((state) => {
          const previousQuotes = quoteRowsByCode(state.step.type === 'table' ? state.step.rows : [])
          const quoteByCode = new Map(
            fetchedQuotes.map((quote) => {
              const previous = previousQuotes.get(quote.code)
              return [quote.code, previous && quotesEqual(previous, quote) ? previous : quote]
            }),
          )
          return { step: { type: 'table', rows: rowsForQuotes(entries, quoteByCode) } }
        })
      } catch (error) {
        if (isStale(currentGeneration) || signal?.aborted) return
        const message = errorMessage(error)
        const entries = loadedEntries
        set((state) => {
          if (entries === undefined || state.step.type !== 'table') {
            return state.step.type === 'table'
              ? { step: { ...state.step, errorLine: message } }
              : { step: { type: 'error', message } }
          }
          const previousQuotes = quoteRowsByCode(state.step.rows)
          return { step: { type: 'table', rows: rowsForQuotes(entries, previousQuotes), errorLine: message } }
        })
      }
    },
    reset: () => {
      generation += 1
      set({ step: { type: 'loading' } })
    },
  }))
}

export const useStockListStore = createStockListStore()
