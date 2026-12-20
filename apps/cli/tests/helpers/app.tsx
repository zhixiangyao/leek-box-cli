import { createElement } from 'react'
import { expect } from 'vitest'

import type { Quote } from '../../src/api/types.ts'
import type { StockListRow } from '../../src/stores/useStockListStore.ts'
import type { StockRemoveEntry } from '../../src/stores/useStockRemoveStore.ts'
import App from '../../src/app.tsx'
import { MIN_TERMINAL_ROWS } from '../../src/components/WindowSizeGuard.tsx'
import { setActiveLocale } from '../../src/i18n/core.ts'
import { DEFAULT_LOCALE } from '../../src/i18n/locale.ts'
import { stockListColumns, tableWidth } from '../../src/lib/quoteTable.ts'
import { useCommandStore } from '../../src/stores/useCommandStore.ts'
import { useDialogConfirmStore } from '../../src/stores/useDialogConfirmStore.ts'
import { useDialogMenuStore } from '../../src/stores/useDialogMenuStore.ts'
import { useDialogRemoveConfirmStore } from '../../src/stores/useDialogRemoveConfirmStore.ts'
import { useDialogStockDetailStore } from '../../src/stores/useDialogStockDetailStore.ts'
import { useInputFocusStore } from '../../src/stores/useInputFocusStore.ts'
import { useMarketIndexStore } from '../../src/stores/useMarketIndexStore.ts'
import { useSettingsStore } from '../../src/stores/useSettingsStore.ts'
import { useStockAddStore } from '../../src/stores/useStockAddStore.ts'
import { useStockListStore } from '../../src/stores/useStockListStore.ts'
import { useStockRemoveStore } from '../../src/stores/useStockRemoveStore.ts'
import { CaptureOutput, createInput, plain, renderInk, type TestInput } from './ink.tsx'

export const STOCK_LIST_COLUMNS = stockListColumns()

export const BOARD_COLUMNS = tableWidth(STOCK_LIST_COLUMNS) + 10
export const BOARD_ROWS = MIN_TERMINAL_ROWS + 6

export const resetStores = () => {
  useStockAddStore.setState(useStockAddStore.getInitialState(), true)
  useStockRemoveStore.setState(useStockRemoveStore.getInitialState(), true)
  useDialogMenuStore.setState(useDialogMenuStore.getInitialState(), true)
  useDialogConfirmStore.setState(useDialogConfirmStore.getInitialState(), true)
  useDialogRemoveConfirmStore.setState(useDialogRemoveConfirmStore.getInitialState(), true)
  useCommandStore.setState(useCommandStore.getInitialState(), true)
  useSettingsStore.setState({ ...useSettingsStore.getInitialState(), language: DEFAULT_LOCALE }, true)
  useDialogStockDetailStore.setState(useDialogStockDetailStore.getInitialState(), true)
  useInputFocusStore.setState(useInputFocusStore.getInitialState(), true)
  useStockListStore.setState(useStockListStore.getInitialState(), true)
  stubMarketIndices()
  setActiveLocale(DEFAULT_LOCALE)
}

export const renderApp = (output: CaptureOutput, input: TestInput = createInput()) =>
  renderInk(createElement(App), { output, input })

export const stubBoardRows = (rows: StockListRow[] = []) => {
  useStockListStore.setState({
    refreshQuotes: async () => {
      useStockListStore.setState({ step: { type: 'table', rows } })
    },
    step: { type: 'table', rows },
  })
}

export const stubMarketIndices = (indices: Quote[] = []) => {
  useMarketIndexStore.setState({ indices, refreshIndices: async () => {} })
}

export const stubRemoveEntries = (entries: StockRemoveEntry[]) => {
  useStockRemoveStore.setState({
    loadEntries: async () => {
      useStockRemoveStore.setState({ entries })
    },
  })
}

export const assertFrameSize = (frame: string, columns: number, rows: number) => {
  const lines = plain(frame).split('\n')
  expect(lines).toHaveLength(rows)
  expect(lines.at(-1)?.length).toBe(columns)
}

const isInverseLine = (line: string) =>
  line
    .split('\x1B[')
    .slice(1)
    .some((sequence) => sequence.slice(0, sequence.indexOf('m')).split(';').includes('7'))

export const selectedCodeIn = (frame: string): string | undefined =>
  frame
    .split('\n')
    .filter(isInverseLine)
    .map((line) => line.match(/sh\d{6}|sz\d{6}/)?.[0])
    .find((code) => code !== undefined)

export const isDimmed = (frame: string) => frame.includes('\u001B[2m')

export const isDimmedAt = (frame: string, text: string) => {
  const index = frame.lastIndexOf(text)
  if (index === -1) throw new Error(`Frame does not contain: ${text}`)
  const prefix = frame.slice(0, index)
  return prefix.lastIndexOf('\u001B[2m') > prefix.lastIndexOf('\u001B[22m')
}
