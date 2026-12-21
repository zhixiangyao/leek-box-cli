import { useInput, useWindowSize } from 'ink'
import { useEffect, useRef, useState } from 'react'

import { DEFAULT_VISIBLE } from '../../../components/ScrollBox.tsx'
import { TABLE_CHROME } from '../../../components/WindowSizeGuard.tsx'
import { useOverlayOpen } from '../../../hooks/useOverlayOpen.ts'
import { usePolling } from '../../../hooks/usePolling.ts'
import { useTranslation } from '../../../hooks/useTranslation.ts'
import { keyDirection } from '../../../lib/keys.ts'
import { scaleColumns, stockListColumns } from '../../../lib/quoteTable.ts'
import { useDialogRemoveConfirmStore } from '../../../stores/useDialogRemoveConfirmStore.ts'
import { useDialogStockDetailStore } from '../../../stores/useDialogStockDetailStore.ts'
import { useMarketIndexStore } from '../../../stores/useMarketIndexStore.ts'
import { useSettingsStore } from '../../../stores/useSettingsStore.ts'
import { useStockListStore } from '../../../stores/useStockListStore.ts'
import {
  clampSelection,
  displayedRows,
  rowIndex,
  scrollOffsetToReveal,
  SORT_MODE_CYCLE,
  type StockListSortMode,
} from '../lib.ts'

export function useStockList() {
  const { columns } = useWindowSize()
  const overlayOpen = useOverlayOpen()
  const { locale } = useTranslation()
  const pollIntervalMs = useSettingsStore((state) => state.quotePollIntervalMs)
  const step = useStockListStore((state) => state.step)
  const refreshQuotes = useStockListStore((state) => state.refreshQuotes)
  const reset = useStockListStore((state) => state.reset)
  const indices = useMarketIndexStore((state) => state.indices)
  const refreshIndices = useMarketIndexStore((state) => state.refreshIndices)
  const openStockDetail = useDialogStockDetailStore((state) => state.open)
  const openRemoveConfirm = useDialogRemoveConfirmStore((state) => state.open)
  const [sortMode, setSortMode] = useState<StockListSortMode>('default')
  const [selectedCode, setSelectedCode] = useState<string>()
  const [scrollOffset, setScrollOffset] = useState(0)
  const [visible, setVisible] = useState(DEFAULT_VISIBLE)
  const viewRef = useRef({ sortMode, selectedCode, scrollOffset, visible })
  useEffect(() => {
    viewRef.current = { sortMode, selectedCode, scrollOffset, visible }
  }, [sortMode, selectedCode, scrollOffset, visible])
  const gPrefix = useRef(false)
  const columnsForLocale = stockListColumns(locale)
  const contentWidth = columns - TABLE_CHROME - (columnsForLocale.length - 1)
  const scaledColumns = scaleColumns(columnsForLocale, contentWidth)
  const rows = displayedRows(step, sortMode)

  async function refreshAndAnchor(signal?: AbortSignal) {
    const beforeRows = displayedRows(useStockListStore.getState().step, viewRef.current.sortMode)
    await refreshQuotes(signal)
    const view = viewRef.current
    const nextRows = displayedRows(useStockListStore.getState().step, view.sortMode)
    if (nextRows.length === 0) {
      setSelectedCode(undefined)
      setScrollOffset(0)
      return
    }
    const preservedIndex = view.selectedCode ? nextRows.findIndex((row) => row.code === view.selectedCode) : -1
    const nextIndex =
      preservedIndex >= 0 ? preservedIndex : clampSelection(rowIndex(beforeRows, view.selectedCode), nextRows.length)
    setSelectedCode(nextRows[nextIndex]?.code)
    setScrollOffset(scrollOffsetToReveal(nextIndex, nextRows.length, view.scrollOffset, view.visible))
  }

  function selectIndex(index: number) {
    if (rows.length === 0) return
    const nextIndex = clampSelection(index, rows.length)
    setSelectedCode(rows[nextIndex]?.code)
    setScrollOffset(scrollOffsetToReveal(nextIndex, rows.length, scrollOffset, visible))
  }

  function moveSelection(delta: 1 | -1) {
    selectIndex(rowIndex(rows, selectedCode) + delta)
  }

  function cycleSortMode() {
    const nextSortMode = SORT_MODE_CYCLE[sortMode]
    const nextIndex = rowIndex(displayedRows(step, nextSortMode), selectedCode)
    setSortMode(nextSortMode)
    setScrollOffset(scrollOffsetToReveal(nextIndex, rows.length, scrollOffset, visible))
  }

  usePolling(refreshAndAnchor, { intervalMs: pollIntervalMs })
  usePolling(refreshIndices, { intervalMs: pollIntervalMs })

  useEffect(() => () => reset(), [reset])

  useEffect(() => {
    if (overlayOpen.open) gPrefix.current = false
  }, [overlayOpen.open])

  useInput(
    (input, key) => {
      if (key.ctrl) return

      const wasGPrefix = gPrefix.current
      gPrefix.current = false

      if (input === 'g') {
        if (wasGPrefix) selectIndex(0)
        else gPrefix.current = true
        return
      }

      if (input === 'G') {
        selectIndex(rows.length - 1)
        return
      }

      if (input === 's') {
        cycleSortMode()
        return
      }

      if (step.type !== 'table' || !selectedCode) return
      const direction = keyDirection(input, key)
      const selectedRow = rows.find((item) => item.code === selectedCode)

      if (key.return) {
        if (selectedRow) openStockDetail(selectedRow.code)
      } else if (input === 'd') {
        if (selectedRow) {
          const name = selectedRow.kind === 'quote' ? selectedRow.quote.name : undefined
          openRemoveConfirm([{ code: selectedRow.code, name }], () => {
            void refreshAndAnchor()
          })
        }
      } else if (direction === 'up') {
        moveSelection(-1)
      } else if (direction === 'down') {
        moveSelection(1)
      }
    },
    { isActive: !overlayOpen.open },
  )

  return {
    step,
    rows,
    indices,
    sortMode,
    selectedCode,
    scrollOffset,
    scaledColumns,
    pollIntervalMs,
    onVisibleChange: setVisible,
  }
}
