import { expect, test } from 'vitest'

import { setActiveLocale, t } from '../../../src/i18n/core.ts'
import { stockListColumns, tableWidth } from '../../../src/lib/quoteTable.ts'
import { useDialogMenuStore } from '../../../src/stores/useDialogMenuStore.ts'
import { useDialogRemoveConfirmStore } from '../../../src/stores/useDialogRemoveConfirmStore.ts'
import { useDialogStockDetailStore } from '../../../src/stores/useDialogStockDetailStore.ts'
import { useSettingsStore } from '../../../src/stores/useSettingsStore.ts'
import { useStockListStore } from '../../../src/stores/useStockListStore.ts'
import {
  assertFrameSize,
  BOARD_COLUMNS,
  BOARD_ROWS,
  renderApp,
  resetStores,
  selectedCodeIn,
  stubBoardRows,
  stubMarketIndices,
} from '../../helpers/app.tsx'
import { missingRow, quote, quoteRow } from '../../helpers/fixtures.ts'
import {
  CaptureOutput,
  createInput,
  plain,
  unmountApp,
  waitForFrame,
  waitForInput,
  waitForLatestFrame,
  waitForState,
} from '../../helpers/ink.tsx'

test('App 的看板命令渲染自己的标题, hint 与列顺序', async () => {
  const output = new CaptureOutput(BOARD_COLUMNS, BOARD_ROWS)

  resetStores()
  stubBoardRows([])

  const instance = renderApp(output)

  try {
    const frame = await waitForFrame(output, 0, (candidate) => {
      const text = plain(candidate)
      return text.includes('自选股票看板') && text.includes('名称') && text.includes('代码')
    })
    expect(plain(frame)).toContain(t('command.stockList.hint'))
    expect(plain(frame)).not.toMatch(/间隔\(-\/\+\)/)
    expect(plain(frame).indexOf('名称')).toBeLessThan(plain(frame).indexOf('代码'))
    assertFrameSize(frame, BOARD_COLUMNS, BOARD_ROWS)
  } finally {
    await unmountApp(instance)
    resetStores()
  }
})

test('App 的看板在自选股为空时显示空列表提示', async () => {
  const output = new CaptureOutput(BOARD_COLUMNS, BOARD_ROWS)
  const input = createInput()

  resetStores()
  useStockListStore.setState({ step: { type: 'empty' }, refreshQuotes: async () => undefined })

  const instance = renderApp(output, input)

  try {
    const frame = await waitForFrame(output, 0, (candidate) => plain(candidate).includes(t('common.watchlistEmpty')))
    expect(plain(frame)).toContain(t('common.watchlistEmpty'))
    input.write('G')
    await waitForInput()
    input.write('\x01')
    await waitForInput()
    expect(plain(output.frames.at(-1) ?? '')).toContain(t('common.watchlistEmpty'))
    assertFrameSize(frame, BOARD_COLUMNS, BOARD_ROWS)
  } finally {
    await unmountApp(instance)
    resetStores()
  }
})

test('App 的看板在行情错误时显示错误与数据源提示', async () => {
  const output = new CaptureOutput(BOARD_COLUMNS, BOARD_ROWS)

  resetStores()
  useStockListStore.setState({
    step: { type: 'error', message: '接口超时' },
    refreshQuotes: async () => undefined,
  })

  const instance = renderApp(output)

  try {
    const frame = await waitForFrame(output, 0, (candidate) => plain(candidate).includes('接口超时'))
    expect(plain(frame)).toContain('接口超时')
    expect(plain(frame)).toContain(t('stockList.sourceError'))
    assertFrameSize(frame, BOARD_COLUMNS, BOARD_ROWS)
  } finally {
    await unmountApp(instance)
    resetStores()
  }
})

test('App 的看板在刷新失败时保留表格并显示失败行', async () => {
  const output = new CaptureOutput(BOARD_COLUMNS, BOARD_ROWS)
  const rows = [missingRow('sh600000')]

  resetStores()
  useStockListStore.setState({
    step: { type: 'table', rows, errorLine: '接口超时' },
    refreshQuotes: async () => undefined,
  })

  const instance = renderApp(output)

  try {
    const frame = await waitForFrame(output, 0, (candidate) =>
      plain(candidate).includes(t('stockList.refreshFailed', { error: '接口超时' })),
    )
    expect(plain(frame)).toContain(t('stockList.refreshFailed', { error: '接口超时' }))
    assertFrameSize(frame, BOARD_COLUMNS, BOARD_ROWS)
  } finally {
    await unmountApp(instance)
    resetStores()
  }
})

test('App 的看板排序键 s: 按涨跌幅排序并在右上角显示方向', async () => {
  const output = new CaptureOutput(BOARD_COLUMNS, BOARD_ROWS)
  const input = createInput()

  resetStores()
  stubBoardRows([missingRow('sz000001'), { kind: 'quote', code: 'sh600000', quote: quote() }])

  const instance = renderApp(output, input)

  try {
    const after = output.frames.length
    const frame = await waitForFrame(output, after, (candidate) => plain(candidate).includes('sh600000'))
    expect(plain(frame)).not.toContain(t('stockList.sort.desc'))
    expect(plain(frame).indexOf('sz000001')).toBeLessThan(plain(frame).indexOf('sh600000'))

    input.write('s')
    const descFrame = await waitForFrame(output, after, (candidate) =>
      plain(candidate).includes(t('stockList.sort.desc')),
    )
    expect(plain(descFrame).indexOf('sh600000')).toBeLessThan(plain(descFrame).indexOf('sz000001'))
    assertFrameSize(descFrame, BOARD_COLUMNS, BOARD_ROWS)

    input.write('s')
    const ascFrame = await waitForFrame(output, after, (candidate) =>
      plain(candidate).includes(t('stockList.sort.asc')),
    )
    expect(plain(ascFrame)).not.toContain(t('stockList.sort.desc'))
  } finally {
    await unmountApp(instance)
    resetStores()
  }
})

test('App 的看板排序后右上角用 | 分隔排序方向与刷新间隔', async () => {
  const output = new CaptureOutput(BOARD_COLUMNS, BOARD_ROWS)
  const input = createInput()
  const interval = t('stockList.refreshInterval', { value: 3000 })

  resetStores()
  useSettingsStore.setState({ quotePollIntervalMs: 3000 })
  stubBoardRows([missingRow('sh600000'), missingRow('sz000001')])

  const instance = renderApp(output, input)

  try {
    const after = output.frames.length
    await waitForFrame(output, after, (candidate) => plain(candidate).includes(interval))

    input.write('s')
    const descFrame = await waitForFrame(output, after, (candidate) =>
      plain(candidate).includes(t('stockList.sort.desc')),
    )
    const corner = plain(descFrame)
      .split('\n')
      .find((line) => line.includes(t('stockList.sort.desc')))
    expect(corner).toContain(`${t('stockList.sort.desc')} | ${interval}`)
    assertFrameSize(descFrame, BOARD_COLUMNS, BOARD_ROWS)
  } finally {
    await unmountApp(instance)
    resetStores()
  }
})

test('App 的看板右上角固定显示刷新间隔', async () => {
  const output = new CaptureOutput(BOARD_COLUMNS, BOARD_ROWS)
  const interval = t('stockList.refreshInterval', { value: 3000 })

  resetStores()
  useSettingsStore.setState({ quotePollIntervalMs: 3000 })
  stubBoardRows([missingRow('sh600000'), missingRow('sz000001')])

  const instance = renderApp(output)

  try {
    const after = output.frames.length
    const frame = await waitForFrame(output, after, (candidate) => plain(candidate).includes(interval))
    const corner = plain(frame)
      .split('\n')
      .find((line) => line.includes(interval))
    expect(corner).toContain(t('command.stockList.title'))
    expect(corner).toContain(`|${interval}|`)
    assertFrameSize(frame, BOARD_COLUMNS, BOARD_ROWS)
  } finally {
    await unmountApp(instance)
    resetStores()
  }
})

test('App 的看板在首轮行情返回前也显示刷新间隔', async () => {
  const output = new CaptureOutput(BOARD_COLUMNS, BOARD_ROWS)
  const interval = t('stockList.refreshInterval', { value: 3000 })

  resetStores()
  useSettingsStore.setState({ quotePollIntervalMs: 3000 })
  useStockListStore.setState({ refreshQuotes: () => new Promise<void>(() => {}) })

  const instance = renderApp(output)

  try {
    const frame = await waitForFrame(output, 0, (candidate) => plain(candidate).includes(t('stockList.loading')))
    expect(plain(frame)).toContain(interval)
    assertFrameSize(frame, BOARD_COLUMNS, BOARD_ROWS)
  } finally {
    await unmountApp(instance)
    resetStores()
  }
})

test('App 的看板上边框中间显示大盘指数', async () => {
  const output = new CaptureOutput(BOARD_COLUMNS, BOARD_ROWS)
  const interval = t('stockList.refreshInterval', { value: 5000 })
  const title = t('command.stockList.title')
  const name = '上证指数'
  const current = 3245.67
  const change = 12.34
  const changePercent = 0.38

  resetStores()
  stubBoardRows([])
  stubMarketIndices([quote({ code: 'sh000001', name, current, change, changePercent })])

  const instance = renderApp(output)

  try {
    const frame = await waitForFrame(output, 0, (candidate) => plain(candidate).includes(name))
    const top = plain(frame).split('\n')[0]!
    expect(top).toContain(title)
    expect(top).toContain(`|${name} ${current} +${change} +${changePercent}%|`)
    expect(top).toContain(`|${interval}|`)
    expect(top.indexOf(title)).toBeLessThan(top.indexOf(name))
    expect(top.indexOf(name)).toBeLessThan(top.indexOf(interval))
    assertFrameSize(frame, BOARD_COLUMNS, BOARD_ROWS)
  } finally {
    await unmountApp(instance)
    resetStores()
  }
})

test('App 的看板按 d 打开删除确认弹窗, n 取消不动看板', async () => {
  const output = new CaptureOutput(BOARD_COLUMNS, BOARD_ROWS)
  const input = createInput()
  const dialogStore = useDialogRemoveConfirmStore
  const title = t('dialogRemoveConfirm.titleConfirm', { count: 1 })
  let refreshCalls = 0

  resetStores()
  useStockListStore.setState({
    step: { type: 'table', rows: [quoteRow('sh600000', 1), missingRow('sz000001')] },
    refreshQuotes: async () => {
      refreshCalls += 1
    },
  })

  const instance = renderApp(output, input)

  try {
    const after = output.frames.length
    await waitForFrame(output, after, (candidate) => selectedCodeIn(candidate) === 'sh600000')
    const beforeRefreshCalls = refreshCalls

    input.write('d')
    const frame = await waitForFrame(output, after, (candidate) => plain(candidate).includes(title))
    expect(plain(frame)).toContain('浦发银行 (sh600000)')
    expect(dialogStore.getState().entries).toStrictEqual([{ code: 'sh600000', name: '浦发银行' }])

    let closedAfter = output.frames.length
    input.write('n')
    const closedFrame = await waitForFrame(output, closedAfter, (candidate) => !plain(candidate).includes(title))
    expect(dialogStore.getState().step.type).toBe('idle')
    expect(refreshCalls).toBe(beforeRefreshCalls)
    expect(selectedCodeIn(closedFrame)).toBe('sh600000')

    input.write('j')
    await waitForFrame(output, closedAfter, (candidate) => selectedCodeIn(candidate) === 'sz000001')
    closedAfter = output.frames.length
    input.write('d')
    await waitForFrame(output, closedAfter, (candidate) => plain(candidate).includes(title))
    expect(dialogStore.getState().entries).toStrictEqual([{ code: 'sz000001', name: undefined }])
  } finally {
    await unmountApp(instance)
    resetStores()
  }
})

test('App 的看板按 d 删除后刷新一次, 那一行消失且选中行回退到邻近行', async () => {
  const output = new CaptureOutput(BOARD_COLUMNS, BOARD_ROWS)
  const input = createInput()
  const dialogStore = useDialogRemoveConfirmStore
  const title = t('dialogRemoveConfirm.titleConfirm', { count: 1 })
  const boardRows = [quoteRow('sh600000', 1), missingRow('sz000001'), missingRow('sz300001')]
  const rowsAfterDelete = [missingRow('sz000001'), missingRow('sz300001')]
  let deleted = false
  let refreshCalls = 0

  resetStores()
  useStockListStore.setState({
    step: { type: 'table', rows: boardRows },
    refreshQuotes: async () => {
      refreshCalls += 1
      useStockListStore.setState({ step: { type: 'table', rows: deleted ? rowsAfterDelete : boardRows } })
    },
  })
  dialogStore.setState({
    confirmDelete: async () => {
      deleted = true
      dialogStore.getState().onRemoved?.(['sh600000'])
      dialogStore.setState({ step: { type: 'idle' }, entries: [], onRemoved: undefined })
    },
  })

  const instance = renderApp(output, input)

  try {
    const after = output.frames.length
    await waitForFrame(output, after, (candidate) => selectedCodeIn(candidate) === 'sh600000')
    const beforeRefreshCalls = refreshCalls

    input.write('d')
    await waitForFrame(output, after, (candidate) => plain(candidate).includes(title))
    expect(dialogStore.getState().onRemoved).toBeDefined()

    input.write('y')
    const frame = await waitForFrame(
      output,
      after,
      (candidate) => !plain(candidate).includes('sh600000') && selectedCodeIn(candidate) === 'sz000001',
    )
    expect(refreshCalls).toBe(beforeRefreshCalls + 1)
    assertFrameSize(frame, BOARD_COLUMNS, BOARD_ROWS)
  } finally {
    await unmountApp(instance)
    resetStores()
  }
})

test('App 的看板排序后方向键按显示顺序移动选中行', async () => {
  const output = new CaptureOutput(BOARD_COLUMNS, BOARD_ROWS)
  const input = createInput()

  resetStores()
  stubBoardRows([quoteRow('sh600000', 1), quoteRow('sz000001', 5), quoteRow('sz300001', -3)])

  const instance = renderApp(output, input)

  try {
    const after = output.frames.length
    await waitForFrame(output, after, (candidate) => selectedCodeIn(candidate) === 'sh600000')

    input.write('s')
    await waitForFrame(
      output,
      after,
      (candidate) => plain(candidate).includes(t('stockList.sort.desc')) && selectedCodeIn(candidate) === 'sh600000',
    )

    input.write('j')
    const movedFrame = await waitForFrame(output, after, (candidate) => selectedCodeIn(candidate) === 'sz300001')
    expect(plain(movedFrame).indexOf('sz000001')).toBeLessThan(plain(movedFrame).indexOf('sh600000'))

    input.write('k')
    await waitForFrame(output, after, (candidate) => selectedCodeIn(candidate) === 'sh600000')
  } finally {
    await unmountApp(instance)
    resetStores()
  }
})

test('App 的看板刷新后按代码保持选中行, 选中股消失时按位置回退', async () => {
  const output = new CaptureOutput(BOARD_COLUMNS, BOARD_ROWS)
  const rowCodes = ['sh600000', 'sz000001', 'sz300001']
  const rounds = [rowCodes, ['sz000001', 'sz300001'], ['sz300001', 'sz000001']]
  let round = 0

  resetStores()
  useSettingsStore.setState({ quotePollIntervalMs: 100 })
  useStockListStore.setState({
    refreshQuotes: async () => {
      const codes = rounds[Math.min(round, rounds.length - 1)]!
      round += 1
      useStockListStore.setState({
        step: { type: 'table', rows: codes.map((code) => missingRow(code)) },
      })
    },
  })

  const instance = renderApp(output)

  try {
    const after = output.frames.length
    await waitForFrame(output, after, (candidate) => selectedCodeIn(candidate) === 'sh600000')

    await waitForFrame(
      output,
      after,
      (candidate) => !plain(candidate).includes('sh600000') && selectedCodeIn(candidate) === 'sz000001',
    )

    await waitForFrame(output, after, (candidate) => {
      const text = plain(candidate)
      return text.indexOf('sz300001') < text.indexOf('sz000001') && selectedCodeIn(candidate) === 'sz000001'
    })
  } finally {
    await unmountApp(instance)
    resetStores()
  }
})

test('App 的看板刷新期间换了选中行, 刷新返回后不回退', async () => {
  const output = new CaptureOutput(BOARD_COLUMNS, BOARD_ROWS)
  const input = createInput()
  const rows = [missingRow('sh600000'), missingRow('sz000001'), missingRow('sz300001')]
  const arrived = [...rows, missingRow('sz000004')]
  let hang = false
  let land = false
  let release: (() => void) | undefined

  resetStores()
  useSettingsStore.setState({ quotePollIntervalMs: 50 })
  useStockListStore.setState({
    step: { type: 'table', rows },
    refreshQuotes: async () => {
      if (hang) {
        await new Promise<void>((resolve) => {
          release = resolve
        })
      }
      useStockListStore.setState({ step: { type: 'table', rows: land ? arrived : rows } })
    },
  })

  const instance = renderApp(output, input)

  try {
    const after = output.frames.length
    const firstFrame = await waitForFrame(output, after, (candidate) => selectedCodeIn(candidate) === 'sh600000')
    assertFrameSize(firstFrame, BOARD_COLUMNS, BOARD_ROWS)

    hang = true
    await waitForState(() => release !== undefined)
    input.write('j')
    await waitForFrame(output, after, (candidate) => selectedCodeIn(candidate) === 'sz000001')
    input.write('j')
    await waitForFrame(output, after, (candidate) => selectedCodeIn(candidate) === 'sz300001')

    land = true
    release?.()
    await waitForFrame(output, after, (candidate) => plain(candidate).includes('sz000004'))
    await waitForInput()
    const frame = await waitForLatestFrame(output, (candidate) => plain(candidate).includes('sz000004'))
    expect(selectedCodeIn(frame)).toBe('sz300001')
    assertFrameSize(frame, BOARD_COLUMNS, BOARD_ROWS)
  } finally {
    await unmountApp(instance)
    resetStores()
  }
})

test('App 的看板排序时选中行还在窗口里就不滑动窗口', async () => {
  const output = new CaptureOutput(BOARD_COLUMNS, BOARD_ROWS)
  const input = createInput()
  const codes = Array.from({ length: 40 }, (_, index) => `sh6000${String(index).padStart(2, '0')}`)
  const percents = codes.map((_, index) => (index === 0 ? 34 : index))

  resetStores()
  stubBoardRows(codes.map((code, index) => quoteRow(code, percents[index]!)))

  const instance = renderApp(output, input)

  try {
    const after = output.frames.length
    await waitForFrame(output, after, (candidate) => selectedCodeIn(candidate) === codes[0])

    input.write('s')
    const frame = await waitForFrame(output, after, (candidate) => plain(candidate).includes(t('stockList.sort.desc')))
    const text = plain(frame)
    expect(selectedCodeIn(frame)).toBe(codes[0])
    expect(text).toContain(codes.at(-1)!)
    assertFrameSize(frame, BOARD_COLUMNS, BOARD_ROWS)
  } finally {
    await unmountApp(instance)
    resetStores()
  }
})

test('App 的看板排序把选中行带到列表底部时窗口跟着贴到底', async () => {
  const output = new CaptureOutput(BOARD_COLUMNS, BOARD_ROWS)
  const input = createInput()
  const codes = Array.from({ length: 40 }, (_, index) => `sh6000${String(index).padStart(2, '0')}`)

  resetStores()
  stubBoardRows(codes.map((code, index) => quoteRow(code, index)))

  const instance = renderApp(output, input)

  try {
    const after = output.frames.length
    await waitForFrame(output, after, (candidate) => selectedCodeIn(candidate) === codes[0])

    input.write('s')
    const frame = await waitForFrame(output, after, (candidate) => plain(candidate).includes(t('stockList.sort.desc')))
    const text = plain(frame)
    expect(text).not.toContain(codes.at(-1)!)
    expect(text).toContain(codes[0]!)
    assertFrameSize(frame, BOARD_COLUMNS, BOARD_ROWS)
  } finally {
    await unmountApp(instance)
    resetStores()
  }
})

test('App 在 en 下渲染英文命令标题与表头', async () => {
  const columns = tableWidth(stockListColumns('en')) + 10
  const output = new CaptureOutput(columns, BOARD_ROWS)
  const input = createInput()

  resetStores()
  useSettingsStore.setState({ language: 'en' })
  setActiveLocale('en')
  stubBoardRows([])

  const instance = renderApp(output, input)

  try {
    const frame = await waitForFrame(output, 0, (candidate) => plain(candidate).includes('Market Cap'))
    expect(plain(frame)).toContain('Watchlist')
    expect(plain(frame)).toContain('Change %')
    expect(plain(frame)).toContain('Turnover %')
    assertFrameSize(frame, columns, BOARD_ROWS)
  } finally {
    await unmountApp(instance)
    resetStores()
  }
})

test('App 在 en 下用本地化单位渲染行情数值', async () => {
  const columns = tableWidth(stockListColumns('en')) + 10
  const output = new CaptureOutput(columns, BOARD_ROWS)
  const input = createInput()

  resetStores()
  useSettingsStore.setState({ language: 'en' })
  setActiveLocale('en')
  stubBoardRows([{ kind: 'quote', code: 'sh600000', quote: quote() }, missingRow('sz000001')])

  const instance = renderApp(output, input)

  try {
    const frame = await waitForFrame(output, 0, (candidate) => plain(candidate).includes('Market Cap'))
    const text = plain(frame)
    expect(text).toContain('611.0K lots')
    expect(text).toContain('550.0M')
    expect(text).toContain('298.75B')
    expect(text).not.toContain('亿')
    expect(text).not.toContain('万手')
    assertFrameSize(frame, columns, BOARD_ROWS)
  } finally {
    await unmountApp(instance)
    resetStores()
  }
})

test('App 的 vim 键: 看板 j/k 移动选中行', async () => {
  const output = new CaptureOutput(BOARD_COLUMNS, BOARD_ROWS)
  const input = createInput()

  resetStores()
  stubBoardRows([missingRow('sh600000'), missingRow('sz000001')])

  const instance = renderApp(output, input)

  try {
    const after = output.frames.length
    const frame = await waitForFrame(output, after, (candidate) => plain(candidate).includes('sh600000'))
    expect(plain(frame)).toContain('选择(↑/↓/j/k/gg/G)')

    input.write('j')
    await waitForFrame(output, after, (candidate) => selectedCodeIn(candidate) === 'sz000001')
    input.write('k')
    await waitForFrame(output, after, (candidate) => selectedCodeIn(candidate) === 'sh600000')
  } finally {
    await unmountApp(instance)
    resetStores()
  }
})

test('App 的看板 vim 键: gg 跳到顶部, G 跳到底部', async () => {
  const output = new CaptureOutput(BOARD_COLUMNS, BOARD_ROWS)
  const input = createInput()
  const codes = Array.from({ length: 40 }, (_, index) => `sh6000${String(index).padStart(2, '0')}`)

  resetStores()
  stubBoardRows(codes.map((code) => missingRow(code)))

  const instance = renderApp(output, input)

  try {
    const after = output.frames.length
    await waitForFrame(output, after, (candidate) => selectedCodeIn(candidate) === codes[0])

    input.write('G')
    const bottomFrame = await waitForFrame(output, after, (candidate) => selectedCodeIn(candidate) === codes.at(-1)!)
    expect(plain(bottomFrame)).not.toContain(codes[0]!)

    input.write('g')
    await waitForInput()
    input.write('k')
    await waitForFrame(output, after, (candidate) => selectedCodeIn(candidate) === codes.at(-2)!)

    input.write('g')
    await waitForInput()
    input.write('g')
    const topFrame = await waitForFrame(output, after, (candidate) => selectedCodeIn(candidate) === codes[0])
    expect(plain(topFrame)).not.toContain(codes.at(-1)!)
    assertFrameSize(topFrame, BOARD_COLUMNS, BOARD_ROWS)
    expect(plain(topFrame)).toContain('选择(↑/↓/j/k/gg/G)')
  } finally {
    await unmountApp(instance)
    resetStores()
  }
})

test('App 的看板 vim 键: gg 的前缀不跨越浮层', async () => {
  const output = new CaptureOutput(BOARD_COLUMNS, BOARD_ROWS)
  const input = createInput()
  const codes = Array.from({ length: 40 }, (_, index) => `sh6000${String(index).padStart(2, '0')}`)

  resetStores()
  stubBoardRows(codes.map((code) => missingRow(code)))

  const instance = renderApp(output, input)

  try {
    const after = output.frames.length
    await waitForFrame(output, after, (candidate) => selectedCodeIn(candidate) === codes[0])

    input.write('G')
    await waitForFrame(output, after, (candidate) => selectedCodeIn(candidate) === codes.at(-1)!)
    input.write('g')
    await waitForInput()
    input.write('\x1B')
    await waitForState(() => useDialogMenuStore.getState().highlightedType !== undefined)
    input.write('\x1B')
    await waitForState(() => useDialogMenuStore.getState().highlightedType === undefined)

    input.write('g')
    await waitForInput()
    input.write('k')
    await waitForFrame(output, after, (candidate) => selectedCodeIn(candidate) === codes.at(-2)!)
  } finally {
    await unmountApp(instance)
    resetStores()
  }
})

test('App 的看板按 Enter 打开选中股票详情, esc 关闭后选中行保持', async () => {
  const output = new CaptureOutput(BOARD_COLUMNS, BOARD_ROWS)
  const input = createInput()
  const detailStore = useDialogStockDetailStore

  resetStores()
  stubBoardRows([quoteRow('sh600000', 1), missingRow('sz000001')])
  detailStore.setState({ refreshChart: async () => undefined })

  const instance = renderApp(output, input)

  try {
    const after = output.frames.length
    await waitForFrame(output, after, (candidate) => selectedCodeIn(candidate) === 'sh600000')

    input.write('\r')
    const detailFrame = await waitForFrame(output, after, (candidate) =>
      plain(candidate).includes(t('dialogStockDetail.hint')),
    )
    expect(detailStore.getState().code).toBe('sh600000')
    expect(plain(detailFrame)).toContain('浦发银行')
    expect(plain(detailFrame)).toContain('sh600000')

    input.write('\x1B')
    await waitForState(() => detailStore.getState().code === undefined)
    const closedFrame = await waitForLatestFrame(
      output,
      (candidate) => !plain(candidate).includes(t('dialogStockDetail.hint')),
    )
    expect(selectedCodeIn(closedFrame)).toBe('sh600000')

    input.write('j')
    await waitForFrame(output, after, (candidate) => selectedCodeIn(candidate) === 'sz000001')
    const beforeMissing = output.frames.length
    input.write('\r')
    const missingFrame = await waitForFrame(output, beforeMissing, (candidate) =>
      plain(candidate).includes(t('dialogStockDetail.hint')),
    )
    expect(detailStore.getState().code).toBe('sz000001')
    expect(plain(missingFrame)).toContain('sz000001')
  } finally {
    await unmountApp(instance)
    resetStores()
  }
})
