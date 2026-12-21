import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import process from 'node:process'

import { expect, test } from 'vitest'

import type { Quote } from '../../src/api/types.ts'
import type { StockEntry } from '../../src/settings/schema.ts'
import { t } from '../../src/i18n/core.ts'
import { yesNoErrorMessage } from '../../src/lib/yesNo.ts'
import { loadStocks } from '../../src/settings/file.ts'
import {
  createStockAddStore,
  MAX_STOCK_ADD_CODES,
  type StockAddDependencies,
  useStockAddStore,
} from '../../src/stores/useStockAddStore.ts'
import { quote, stockEntry } from '../helpers/fixtures.ts'

const addStore = (overrides: Partial<StockAddDependencies> = {}) =>
  createStockAddStore({
    stocksAdd: async () => 1,
    fetchQuotes: async (codes) => codes.map((code) => quote({ code, name: code })),
    normalizeCode: (input) => (input === '600000' ? 'sh600000' : input === '000001' ? 'sz000001' : undefined),
    now: () => '2026-08-20T00:00:00.000Z',
    ...overrides,
  })

test('添加股票时批量报告最终加锁写入发现的重复项', async () => {
  const entries: StockEntry[][] = []
  const store = createStockAddStore({
    stocksAdd: async (stocks) => {
      entries.push(stocks)
      return 1
    },
    fetchQuotes: async (codes) =>
      codes.map((code) => quote({ code, name: code === 'sh600000' ? '浦发银行' : '平安银行' })),
    normalizeCode: (input) => (input === '600000' ? 'sh600000' : input === '000001' ? 'sz000001' : undefined),
    now: () => '2026-08-20T00:00:00.000Z',
  })

  await store.getState().handleCodeInput('600000, 000001')
  expect(store.getState().step.type).toBe('confirm')
  await store.getState().handleConfirm('y')
  expect(entries).toStrictEqual([[stockEntry('sh600000'), stockEntry('sz000001')]])
  expect(store.getState().step).toStrictEqual({
    type: 'done',
    message: '已添加 1 个股票, 1 个已在自选股中.',
  })
})

test('StockAdd store 空输入或无法识别的代码记录错误并重挂载输入框', async () => {
  const store = addStore()

  await store.getState().handleCodeInput(' , ')
  expect(store.getState().step.type).toBe('input-code')
  expect(store.getState().codeInput.error).toBe('无法识别股票代码, 请用英文逗号分隔 6 位股票代码.')

  const token = store.getState().codeInput.resetToken
  await store.getState().handleCodeInput('abc')
  expect(store.getState().codeInput.error).toBe('无法识别股票代码, 请用英文逗号分隔 6 位股票代码.')
  expect(store.getState().codeInput.resetToken).toBe(token + 1)
})

test('StockAdd store 超过单次添加上限时留在输入态并提示', async () => {
  let fetchCalls = 0
  const store = createStockAddStore({
    stocksAdd: async () => 0,
    fetchQuotes: async () => {
      fetchCalls += 1
      return []
    },
    normalizeCode: (value) => `sh${value}`,
    now: () => '2026-08-20T00:00:00.000Z',
  })
  const codes = Array.from({ length: MAX_STOCK_ADD_CODES + 1 }, (_unused, index) => String(index).padStart(6, '0'))

  await store.getState().handleCodeInput(codes.join(','))

  expect(store.getState().step).toStrictEqual({ type: 'input-code' })
  expect(store.getState().codeInput.error).toBe(t('stockAdd.tooManyCodes', { max: MAX_STOCK_ADD_CODES }))
  expect(fetchCalls).toBe(0)
})

test('StockAdd store 重复输入的代码只校验并展示一份', async () => {
  const store = addStore({
    fetchQuotes: async (codes) =>
      codes.map((code) =>
        code === 'sh600000' ? quote({ code, name: '浦发银行' }) : quote({ code, name: '平安银行' }),
      ),
  })

  await store.getState().handleCodeInput('600000, 600000, 000001')
  expect(store.getState().step).toStrictEqual({
    type: 'confirm',
    entries: [
      { code: 'sh600000', name: '浦发银行', current: 10 },
      { code: 'sz000001', name: '平安银行', current: 10 },
    ],
  })
})

test('StockAdd store 行情缺失时报告未找到的代码', async () => {
  const store = addStore({
    fetchQuotes: async (codes) =>
      codes.filter((code) => code !== 'sh600000').map((code) => quote({ code, name: code })),
  })

  await store.getState().handleCodeInput('600000, 000001')
  expect(store.getState().step).toStrictEqual({ type: 'error', message: '未找到股票代码: sh600000.' })
})

test('StockAdd store 行情请求失败时进入 error', async () => {
  const store = addStore({
    fetchQuotes: async () => {
      throw new Error('接口超时')
    },
  })

  await store.getState().handleCodeInput('600000')
  expect(store.getState().step).toStrictEqual({ type: 'error', message: '接口超时' })
})

test('StockAdd store 确认阶段回答非 y/n 时提示错误并保持确认', async () => {
  const store = addStore()
  await store.getState().handleCodeInput('600000')
  expect(store.getState().step.type).toBe('confirm')

  const token = store.getState().confirmInput.resetToken
  await store.getState().handleConfirm('x')
  expect(store.getState().step.type).toBe('confirm')
  expect(store.getState().confirmInput.error).toBe(yesNoErrorMessage())
  expect(store.getState().confirmInput.resetToken).toBe(token + 1)
})

test('StockAdd store 回答 n 时取消并提示', async () => {
  const store = addStore()
  await store.getState().handleCodeInput('600000')
  await store.getState().handleConfirm('n')
  expect(store.getState().step).toStrictEqual({ type: 'done', message: '已取消.' })
})

test('StockAdd store 全部已存在时进入 already-exists', async () => {
  const store = addStore({ stocksAdd: async () => 0 })

  await store.getState().handleCodeInput('600000')
  await store.getState().handleConfirm('y')
  expect(store.getState().step).toStrictEqual({
    type: 'already-exists',
    entries: [{ code: 'sh600000', name: 'sh600000', current: 10 }],
  })
})

test('StockAdd store 写入失败时报告错误', async () => {
  const store = addStore({
    stocksAdd: async () => {
      throw new Error('锁超时')
    },
  })

  await store.getState().handleCodeInput('600000')
  await store.getState().handleConfirm('y')
  expect(store.getState().step).toStrictEqual({ type: 'error', message: '写入自选股失败: 锁超时' })
})

test('StockAdd store 非对应阶段的动作被忽略', async () => {
  const store = addStore()

  await store.getState().handleConfirm('y')
  expect(store.getState().step.type).toBe('input-code')

  await store.getState().handleCodeInput('600000')
  const confirmStep = store.getState().step
  await store.getState().handleCodeInput('000001')
  expect(store.getState().step).toStrictEqual(confirmStep)
})

test('StockAdd store reset 作废在途校验并回到输入阶段', async () => {
  let resolveFetch!: (quotes: Quote[]) => void
  const store = addStore({
    fetchQuotes: () =>
      new Promise((resolve) => {
        resolveFetch = resolve
      }),
  })

  const pending = store.getState().handleCodeInput('600000')
  store.getState().reset()
  resolveFetch([quote({ code: 'sh600000', name: '浦发银行' })])
  await pending

  expect(store.getState().step.type).toBe('input-code')
})

test('reset 之后在途的校验失败与写入结果都不落地', async () => {
  let rejectFetch!: (error: Error) => void
  const fetchStore = addStore({
    fetchQuotes: () =>
      new Promise((_resolve, reject) => {
        rejectFetch = reject
      }),
  })
  const fetchPending = fetchStore.getState().handleCodeInput('600000')
  fetchStore.getState().reset()
  rejectFetch(new Error('接口超时'))
  await fetchPending
  expect(fetchStore.getState().step.type).toBe('input-code')

  let resolveWrite!: (count: number) => void
  const writeStore = addStore({
    stocksAdd: () =>
      new Promise((resolve) => {
        resolveWrite = resolve
      }),
  })
  await writeStore.getState().handleCodeInput('600000')
  const writePending = writeStore.getState().handleConfirm('y')
  writeStore.getState().reset()
  resolveWrite(1)
  await writePending
  expect(writeStore.getState().step.type).toBe('input-code')

  let rejectWrite!: (error: Error) => void
  const failStore = addStore({
    stocksAdd: () =>
      new Promise((_resolve, reject) => {
        rejectWrite = reject
      }),
  })
  await failStore.getState().handleCodeInput('600000')
  const failPending = failStore.getState().handleConfirm('y')
  failStore.getState().reset()
  rejectWrite(new Error('锁超时'))
  await failPending
  expect(failStore.getState().step.type).toBe('input-code')
})

test('默认依赖的 store 用当前时间写入 addedAt', async () => {
  const configHome = await mkdtemp(join(tmpdir(), 'leek-box-cli-add-'))
  const previousConfigHome = process.env['XDG_CONFIG_HOME']

  try {
    process.env['XDG_CONFIG_HOME'] = configHome
    useStockAddStore.setState({
      step: { type: 'confirm', entries: [{ code: 'sh600000', name: '浦发银行', current: 10 }] },
    })

    await useStockAddStore.getState().handleConfirm('y')

    expect(useStockAddStore.getState().step.type).toBe('done')
    const added = (await loadStocks()).find((entry) => entry.code === 'sh600000')
    expect(added?.addedAt).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/)
  } finally {
    useStockAddStore.setState(useStockAddStore.getInitialState(), true)
    if (previousConfigHome === undefined) delete process.env['XDG_CONFIG_HOME']
    else process.env['XDG_CONFIG_HOME'] = previousConfigHome
    await rm(configHome, { recursive: true, force: true })
  }
})
