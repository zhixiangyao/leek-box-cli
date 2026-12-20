import process from 'node:process'

import { afterEach, expect, test, vi } from 'vitest'

import type { RunDependencies, StartApp } from '../src/cli/run.ts'
import { t } from '../src/i18n/core.ts'
import { APP_NAME } from '../src/lib/version.ts'
import { useCommandStore } from '../src/stores/useCommandStore.ts'

const mocks = vi.hoisted(() => {
  const state: { startApp?: StartApp; runCalls: number } = { runCalls: 0 }
  const originalTitle = globalThis.process.title
  return {
    state,
    originalTitle,
    run: vi.fn(async (dependencies: RunDependencies) => {
      state.runCalls += 1
      state.startApp = dependencies.startApp
    }),
    render: vi.fn(),
    startSettingsPersistence: vi.fn(),
  }
})

vi.mock('../src/cli/run.ts', () => ({ run: mocks.run }))
vi.mock('ink', () => ({ render: mocks.render }))
vi.mock('../src/app.tsx', () => ({ default: () => null }))
vi.mock('../src/settings/persistence.ts', () => ({ startSettingsPersistence: mocks.startSettingsPersistence }))

import '../src/main.tsx'

afterEach(() => {
  useCommandStore.setState(useCommandStore.getInitialState(), true)
  process.title = mocks.originalTitle
  process.exitCode = undefined
})

const startApp = () => {
  const captured = mocks.state.startApp
  if (!captured) throw new Error('main did not pass startApp to run')
  return captured
}

test('main 设置进程标题并把 startApp 交给 run', () => {
  expect(process.title).toBe(APP_NAME)
  expect(mocks.state.runCalls).toBe(1)
  expect(startApp()).toBeTypeOf('function')
})

test('startApp 写入初始命令并以 alternate screen 启动 Ink, 退出时 flush 持久化', async () => {
  const stop = vi.fn(async () => true)
  mocks.render.mockReturnValue({ waitUntilExit: async () => undefined })
  mocks.startSettingsPersistence.mockResolvedValue({ stop })

  await startApp()({ command: 'settings' })

  expect(mocks.startSettingsPersistence).toHaveBeenCalledWith(expect.any(Function), undefined)
  expect(useCommandStore.getState().command).toBe('settings')
  expect(mocks.render).toHaveBeenCalledWith(expect.anything(), {
    alternateScreen: true,
    concurrent: true,
    maxFps: 60,
  })
  expect(stop).toHaveBeenCalledTimes(1)
  expect(process.exitCode).toBeUndefined()
})

test('持久化错误经 console.error 报告', async () => {
  mocks.render.mockReturnValue({ waitUntilExit: async () => undefined })
  mocks.startSettingsPersistence.mockResolvedValue({ stop: async () => true })
  const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined)

  try {
    await startApp()({})
    const onError = mocks.startSettingsPersistence.mock.calls.at(-1)![0] as (error: unknown) => void
    onError(new Error('磁盘已满'))

    expect(errorSpy).toHaveBeenCalledWith(t('app.persistenceFailed', { error: '磁盘已满' }))
  } finally {
    errorSpy.mockRestore()
  }
})

test('持久化没有成功 flush 时置退出码 1', async () => {
  mocks.render.mockReturnValue({ waitUntilExit: async () => undefined })
  mocks.startSettingsPersistence.mockResolvedValue({ stop: async () => false })

  await startApp()({})

  expect(process.exitCode).toBe(1)
})
