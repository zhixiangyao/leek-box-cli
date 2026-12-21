import { setTimeout as delay } from 'node:timers/promises'

import { Box } from 'ink'
import { createElement } from 'react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import type { Quote } from '../../../src/api/types.ts'
import MarketIndexTicker from '../../../src/components/MarketIndexTicker/index.tsx'
import { INDEX_FRAME_MS, INDEX_SWITCH_MS, INDEX_TRANSITION_MS } from '../../../src/components/MarketIndexTicker/lib.ts'
import { quote } from '../../helpers/fixtures.ts'
import { CaptureOutput, plain, renderInk, unmountApp, waitForFrame, waitForInput } from '../../helpers/ink.tsx'

const COLUMNS = 40
const ROWS = 3

const FRAME_TICKS = INDEX_TRANSITION_MS / INDEX_FRAME_MS

const SHANGHAI = quote({
  code: 'sh000001',
  name: '上证指数',
  current: 3245.67,
  change: 12.34,
  changePercent: 0.38,
})

const SHENZHEN = quote({
  code: 'sz399001',
  name: '深证成指',
  current: 12424.66,
  change: -196.24,
  changePercent: -1.55,
})

const renderTicker = (indices: Quote[]) => {
  const output = new CaptureOutput(COLUMNS, ROWS)
  const instance = renderInk(
    createElement(Box, { width: COLUMNS, height: ROWS }, createElement(MarketIndexTicker, { indices })),
    { output },
  )
  return { output, instance }
}

const advanceUntilFrame = async (
  output: CaptureOutput,
  from: number,
  predicate: (text: string) => boolean,
): Promise<string> => {
  for (let attempt = 0; attempt <= FRAME_TICKS + 1; attempt += 1) {
    await waitForInput()
    const frame = output.frames.slice(from).findLast((candidate) => predicate(plain(candidate)))
    if (frame !== undefined) return plain(frame)
    vi.advanceTimersByTime(INDEX_FRAME_MS)
  }

  throw new Error('打字机没有写出预期的帧')
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] })
})

afterEach(() => {
  vi.useRealTimers()
})

test('index ticker 首帧整行显示第一个指数, 不播动画', async () => {
  const { output, instance } = renderTicker([SHANGHAI, SHENZHEN])

  try {
    const frame = await waitForFrame(output, 0, (candidate) => plain(candidate).includes('上证指数'))
    expect(plain(frame)).toContain('上证指数 3245.67 +12.34 +0.38%')
    expect(plain(frame)).not.toContain('深证成指')
  } finally {
    await unmountApp(instance)
  }
})

test('index ticker 每 5 秒换一个指数, 1 秒内从左往右把新行写出来', async () => {
  const { output, instance } = renderTicker([SHANGHAI, SHENZHEN])

  try {
    await waitForFrame(output, 0, (candidate) => plain(candidate).includes('上证指数'))

    await waitForInput()
    const afterSwitch = output.frames.length
    vi.advanceTimersByTime(INDEX_SWITCH_MS)
    await waitForFrame(output, afterSwitch, (candidate) => !plain(candidate).includes('上证指数'))

    const half = await advanceUntilFrame(
      output,
      afterSwitch,
      (text) => text.includes('深证成指') && !text.includes('-1.55%'),
    )
    expect(half).toContain('深证成指')

    const full = await advanceUntilFrame(output, afterSwitch, (text) => text.includes('-1.55%'))
    expect(full).toContain('深证成指 12424.66 -196.24 -1.55%')
  } finally {
    await unmountApp(instance)
  }
})

test('index ticker 只有一个指数时不轮播', async () => {
  const { output, instance } = renderTicker([SHANGHAI])

  try {
    await waitForFrame(output, 0, (candidate) => plain(candidate).includes('上证指数'))

    vi.advanceTimersByTime(20_000)
    await delay(50)
    expect(plain(output.frames.at(-1) ?? '')).toContain('上证指数 3245.67 +12.34 +0.38%')
  } finally {
    await unmountApp(instance)
  }
})

test('index ticker 在行情到达前不渲染任何东西', async () => {
  const { output, instance } = renderTicker([])

  try {
    await waitForFrame(output, 0, (candidate) => plain(candidate).includes('\n'))
    expect(plain(output.frames.at(-1) ?? '').trim()).toBe('')
  } finally {
    await unmountApp(instance)
  }
})
