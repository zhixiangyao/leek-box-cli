import process from 'node:process'

import { beforeEach, expect, test, vi } from 'vitest'

import { run, type RunDependencies } from '../../src/cli/run.ts'
import { setActiveLocale, t } from '../../src/i18n/core.ts'
import { DEFAULT_LOCALE } from '../../src/i18n/locale.ts'
import { APP_VERSION } from '../../src/lib/version.ts'
import { COMMAND_LIST } from '../../src/navigation/registry.ts'
import { createDocument, DEFAULT_SETTINGS } from '../../src/settings/schema.ts'

type CliResult = Awaited<ReturnType<RunDependencies['parseCli']>>

const cliResult = (overrides: Partial<CliResult> = {}): CliResult => ({
  settingsDocument: undefined,
  helpMessage: 'HELP',
  command: undefined,
  showHelp: false,
  showVersion: false,
  unknownCommand: undefined,
  ...overrides,
})

const startApp = vi.fn(async () => {})

beforeEach(() => {
  setActiveLocale(DEFAULT_LOCALE)
  process.exitCode = undefined
  startApp.mockClear()
})

test('run 在 -h 时打印 help 并跳过应用启动', async () => {
  const log = vi.spyOn(console, 'log').mockImplementation(() => {})

  await run({ parseCli: async () => cliResult({ showHelp: true }), startApp })

  expect(log).toHaveBeenCalledWith('HELP')
  expect(startApp).not.toHaveBeenCalled()
  expect(process.exitCode).toBeUndefined()
})

test('run 在 -v 时打印 APP_VERSION 并跳过应用启动', async () => {
  const log = vi.spyOn(console, 'log').mockImplementation(() => {})

  await run({ parseCli: async () => cliResult({ showVersion: true }), startApp })

  expect(log).toHaveBeenCalledWith(APP_VERSION)
  expect(startApp).not.toHaveBeenCalled()
  expect(process.exitCode).toBeUndefined()
})

test('run 同时收到版本与 help 时只打印版本', async () => {
  const log = vi.spyOn(console, 'log').mockImplementation(() => {})

  await run({ parseCli: async () => cliResult({ showHelp: true, showVersion: true }), startApp })

  expect(log).toHaveBeenCalledTimes(1)
  expect(log).toHaveBeenCalledWith(APP_VERSION)
  expect(startApp).not.toHaveBeenCalled()
})

test('run 在未知命令时打印错误与 help 并置退出码 2', async () => {
  const errorLog = vi.spyOn(console, 'error').mockImplementation(() => {})
  const log = vi.spyOn(console, 'log').mockImplementation(() => {})

  await run({ parseCli: async () => cliResult({ unknownCommand: 'foo' }), startApp })

  expect(errorLog).toHaveBeenCalledWith(t('cli.unknownCommand', { command: 'foo' }))
  expect(errorLog).toHaveBeenCalledWith(t('cli.availableCommands', { commands: COMMAND_LIST.join(', ') }))
  expect(log).toHaveBeenCalledWith('HELP')
  expect(startApp).not.toHaveBeenCalled()
  expect(process.exitCode).toBe(2)
})

test('run 在未知命令同时带 help/version 时仍按未知命令退出', async () => {
  const errorLog = vi.spyOn(console, 'error').mockImplementation(() => {})
  const log = vi.spyOn(console, 'log').mockImplementation(() => {})

  await run({
    parseCli: async () => cliResult({ unknownCommand: 'foo', showHelp: true, showVersion: true }),
    startApp,
  })

  expect(errorLog).toHaveBeenCalledWith(t('cli.unknownCommand', { command: 'foo' }))
  expect(log).toHaveBeenCalledWith('HELP')
  expect(log).not.toHaveBeenCalledWith(APP_VERSION)
  expect(startApp).not.toHaveBeenCalled()
  expect(process.exitCode).toBe(2)
})

test('run 的一次性输出吞掉 stdout 的 EPIPE, 其它 stdout 错误照常抛出', async () => {
  vi.spyOn(console, 'log').mockImplementation(() => {})
  const existingListeners = process.stdout.listeners('error') as Array<(...args: unknown[]) => void>
  process.stdout.removeAllListeners('error')
  try {
    expect(() => process.stdout.emit('error', Object.assign(new Error('boom'), { code: 'ENOSPC' }))).toThrow('boom')

    await run({ parseCli: async () => cliResult({ showVersion: true }), startApp })

    const brokenPipe = Object.assign(new Error('broken pipe'), { code: 'EPIPE' })
    expect(() => process.stdout.emit('error', brokenPipe)).not.toThrow()
    expect(() => process.stdout.emit('error', Object.assign(new Error('boom'), { code: 'ENOSPC' }))).toThrow('boom')
  } finally {
    process.stdout.removeAllListeners('error')
    for (const listener of existingListeners) process.stdout.on('error', listener)
  }
})

test('run 把 parseCli 的 command 与文档原样传给 startApp', async () => {
  const settingsDocument = createDocument(DEFAULT_SETTINGS, [])

  await run({ parseCli: async () => cliResult({ settingsDocument, command: 'stock-add' }), startApp })

  expect(startApp).toHaveBeenCalledWith({ settingsDocument, command: 'stock-add' })
  expect(process.exitCode).toBeUndefined()
})

test('run 把 parseCli 的异常报成 app.runFailed 并置退出码 1', async () => {
  const errorLog = vi.spyOn(console, 'error').mockImplementation(() => {})

  await run({
    parseCli: async () => {
      throw new Error('bad flag')
    },
    startApp,
  })

  expect(errorLog).toHaveBeenCalledWith(t('app.runFailed', { error: 'bad flag' }))
  expect(startApp).not.toHaveBeenCalled()
  expect(process.exitCode).toBe(1)
})

test('run 把 startApp 的异常报成 app.runFailed 并置退出码 1', async () => {
  const errorLog = vi.spyOn(console, 'error').mockImplementation(() => {})

  await run({
    parseCli: async () => cliResult(),
    startApp: async () => {
      throw new Error('render failed')
    },
  })

  expect(errorLog).toHaveBeenCalledWith(t('app.runFailed', { error: 'render failed' }))
  expect(process.exitCode).toBe(1)
})
