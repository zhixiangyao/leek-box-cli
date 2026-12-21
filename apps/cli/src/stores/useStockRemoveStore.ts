import { create } from 'zustand'

import type { StockEntry } from '../settings/schema.ts'
import { fetchQuoteNames } from '../api/index.ts'
import { errorMessage } from '../lib/error.ts'
import { loadStocks } from '../settings/file.ts'

export type StockRemoveEntry = { code: string; name: string | undefined }

type StockRemoveState = {
  entries: StockRemoveEntry[]
  errorMessage: string | undefined
  resetToken: number
  loadEntries: () => Promise<void>
  removeByCodes: (codes: readonly string[]) => void
}

export type StockRemoveDependencies = {
  loadStocks: typeof loadStocks
  fetchQuoteNames: typeof fetchQuoteNames
}

const defaultDependencies: StockRemoveDependencies = { loadStocks, fetchQuoteNames }

export function createStockRemoveStore(dependencies: StockRemoveDependencies = defaultDependencies) {
  let generation = 0
  const isStale = (value: number) => value !== generation

  return create<StockRemoveState>()((set) => ({
    entries: [],
    errorMessage: undefined,
    resetToken: 0,
    loadEntries: async () => {
      const currentGeneration = ++generation
      set({ entries: [], errorMessage: undefined })
      let stocks: StockEntry[]
      try {
        stocks = await dependencies.loadStocks()
      } catch (error) {
        if (isStale(currentGeneration)) return
        set({ entries: [], errorMessage: errorMessage(error) })
        return
      }
      if (isStale(currentGeneration)) return
      const codes = stocks.map(({ code }) => code)
      set({ entries: stocks.map(({ code }) => ({ code, name: undefined })) })

      try {
        const fetchedQuoteNames = await dependencies.fetchQuoteNames(codes)
        if (isStale(currentGeneration)) return
        const nameByCode = new Map(fetchedQuoteNames)
        set((state) => ({ entries: state.entries.map(({ code }) => ({ code, name: nameByCode.get(code) })) }))
      } catch (error) {
        if (isStale(currentGeneration)) return
        const message = errorMessage(error)
        set((state) => (state.entries.length > 0 ? { errorMessage: message } : state))
      }
    },
    removeByCodes: (codes) => {
      const drop = new Set(codes)
      set((state) => {
        const entries = state.entries.filter((entry) => !drop.has(entry.code))
        return {
          entries,
          errorMessage: entries.length === 0 && state.entries.length > 0 ? undefined : state.errorMessage,
          resetToken: state.resetToken + 1,
        }
      })
    },
  }))
}

export const useStockRemoveStore = createStockRemoveStore()
