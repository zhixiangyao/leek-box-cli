import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import process from 'node:process'

import { afterAll, beforeAll, expect, test } from 'vitest'

import { genHelpMessage, parseCli } from '../../src/cli/args.ts'
import { createTranslator, getActiveLocale, t } from '../../src/i18n/core.ts'
import { detectLocale } from '../../src/i18n/locale.ts'
import { APP_NAME } from '../../src/lib/version.ts'
import { COMMAND_REGISTRY_ENTRIES } from '../../src/navigation/registry.ts'
import { settingsPath } from '../../src/settings/file.ts'
import { createDocument, CURRENT_SCHEMA_VERSION, DEFAULT_SETTINGS } from '../../src/settings/schema.ts'

let configHome: string
let previousConfigHome: string | undefined

const writeSettings = async (content: string) => {
  await mkdir(dirname(settingsPath()), { recursive: true })
  await writeFile(settingsPath(), content, 'utf8')
}

const validSettings = () => JSON.stringify(createDocument({ ...DEFAULT_SETTINGS, language: 'en' }, []))

beforeAll(async () => {
  configHome = await mkdtemp(join(tmpdir(), 'leek-box-cli-args-'))
  previousConfigHome = process.env['XDG_CONFIG_HOME']
  process.env['XDG_CONFIG_HOME'] = configHome

  await writeSettings(validSettings())
})

afterAll(async () => {
  if (previousConfigHome === undefined) delete process.env['XDG_CONFIG_HOME']
  else process.env['XDG_CONFIG_HOME'] = previousConfigHome
  await rm(configHome, { recursive: true, force: true })
})

test('genHelpMessage 列出全部注册命令及其描述', () => {
  const help = genHelpMessage()
  for (const [command, { description }] of COMMAND_REGISTRY_ENTRIES) {
    expect(help).toContain(command)
    expect(help).toContain(t(description))
  }
  expect(help).toContain(`$ ${APP_NAME} [command]`)
  expect(help).toContain('--help')
  expect(help).toContain('--version')
})

const parseWithArgv = async (...argv: string[]) => {
  const original = process.argv
  process.argv = ['node', 'main.mjs', ...argv]
  try {
    return await parseCli()
  } finally {
    process.argv = original
  }
}

test('parseCli 识别已知命令与 help/version 标志', async () => {
  expect(await parseWithArgv('settings')).toMatchObject({
    command: 'settings',
    showHelp: false,
    showVersion: false,
  })
  expect(await parseWithArgv('--help')).toMatchObject({ command: undefined, showHelp: true, showVersion: false })
  expect(await parseWithArgv('-h')).toMatchObject({ showHelp: true, showVersion: false })
  expect(await parseWithArgv('--version')).toMatchObject({ showHelp: false, showVersion: true })
  expect(await parseWithArgv('-v')).toMatchObject({ showHelp: false, showVersion: true })
  expect(await parseWithArgv('-hv')).toMatchObject({ showHelp: true, showVersion: true })
})

test('parseCli 认得落在命令名之后的 help/version 标志', async () => {
  expect(await parseWithArgv('settings', '-h')).toMatchObject({ command: 'settings', showHelp: true })
  expect(await parseWithArgv('settings', '-v')).toMatchObject({ command: 'settings', showVersion: true })
  expect(await parseWithArgv('stock-add', '--version')).toMatchObject({ command: 'stock-add', showVersion: true })
})

test('parseCli 把未知命令交给入口, 不启动应用', async () => {
  expect(await parseWithArgv('unknown-command')).toMatchObject({
    command: undefined,
    unknownCommand: 'unknown-command',
    showHelp: false,
    showVersion: false,
  })
})

test('parseCli 按设置文件中的 language 生成帮助文案, 供入口直接打印', async () => {
  const { helpMessage } = await parseWithArgv('--help')

  expect(getActiveLocale()).toBe('en')
  expect(helpMessage).toContain(createTranslator('en')('cli.usage'))
})

test('parseCli 回传已读到的设置文档, 供 startSettingsPersistence 复用', async () => {
  const { settingsDocument } = await parseWithArgv()

  expect(settingsDocument?.language).toBe('en')
})

test('parseCli 无命令时返回 undefined 命令, 由路由回退到默认看板', async () => {
  expect(await parseWithArgv()).toMatchObject({ command: undefined, showHelp: false })
})

test('parseCli 在设置文件损坏时不抛错, 回退系统语言并照常生成 help', async () => {
  await writeSettings('{ 无法解析')
  try {
    const { settingsDocument, helpMessage } = await parseWithArgv('--help')

    expect(settingsDocument).toBeUndefined()
    expect(getActiveLocale()).toBe(detectLocale())
    expect(helpMessage).toContain(t('cli.usage'))
  } finally {
    await writeSettings(validSettings())
  }
})

test('配置版本过新时 -v 与 -h 照常可用, 报错留给 initializeSettings', async () => {
  await writeSettings(
    JSON.stringify({
      ...createDocument(DEFAULT_SETTINGS, []),
      schemaVersion: CURRENT_SCHEMA_VERSION + 1,
      language: 'zh-hant',
    }),
  )
  try {
    expect(await parseWithArgv('-v')).toMatchObject({ settingsDocument: undefined, showVersion: true })
    expect(await parseWithArgv('-h')).toMatchObject({ settingsDocument: undefined, showHelp: true })
    expect(getActiveLocale()).toBe('zh-hant')
  } finally {
    await writeSettings(validSettings())
  }
})
