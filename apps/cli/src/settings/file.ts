import { randomUUID } from 'node:crypto'
import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'
import process from 'node:process'

import { t } from '../i18n/core.ts'
import { errorMessage } from '../lib/error.ts'
import { isWindows } from '../lib/is.ts'
import { APP_VERSION } from '../lib/version.ts'
import { withFileLock } from './lock.ts'
import {
  createDocument,
  CURRENT_SCHEMA_VERSION,
  DEFAULT_SETTINGS,
  parseSettingsDocument,
  parseStocks,
  SchemaVersionTooNewError,
  type Settings,
  type SettingsDocument,
  settingsFromDocument,
  type StockEntry,
} from './schema.ts'

const configDirectory = () => {
  const explicitConfigHome = process.env['XDG_CONFIG_HOME']
  if (explicitConfigHome) return join(explicitConfigHome, 'leek-box-cli')
  if (isWindows()) {
    const appData = process.env['APPDATA']
    if (appData) return join(appData, 'leek-box-cli')
  }
  return join(homedir(), '.config', 'leek-box-cli')
}

export function settingsPath(): string {
  return join(configDirectory(), 'settings.json')
}

const stripBom = (text: string): string => (text.charCodeAt(0) === 0xfeff ? text.slice(1) : text)

const readJsonFile = async (path: string): Promise<unknown | undefined> => {
  try {
    return JSON.parse(stripBom(await readFile(path, 'utf8'))) as unknown
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return undefined
    throw error
  }
}

export const loadExistingSettings = async (): Promise<SettingsDocument | undefined> => {
  const path = settingsPath()
  try {
    const value = await readJsonFile(path)
    return value === undefined ? undefined : parseSettingsDocument(value, path)
  } catch (error) {
    if (error instanceof SchemaVersionTooNewError) throw error
    throw new Error(t('settings.error.corruptFile', { path, error: errorMessage(error) }))
  }
}

const writeSettingsFile = async (document: SettingsDocument): Promise<void> => {
  const path = settingsPath()
  const normalized = parseSettingsDocument(document, path)
  const stamped = { ...normalized, schemaVersion: CURRENT_SCHEMA_VERSION, appVersion: APP_VERSION }
  await mkdir(dirname(path), { recursive: true })
  const temporaryPath = `${path}.${process.pid}.${randomUUID()}.tmp`
  try {
    await writeFile(temporaryPath, `${JSON.stringify(stamped, null, 2)}\n`, 'utf8')
    await rename(temporaryPath, path)
  } finally {
    await rm(temporaryPath, { force: true })
  }
}

const DEFAULT_STOCK_CODES: readonly string[] = ['sz002156', 'sh600584', 'sh688825']

const createDefaultStocks = (): StockEntry[] => {
  const addedAt = new Date().toISOString()
  return DEFAULT_STOCK_CODES.map((code) => ({ code, addedAt }))
}

const loadOrCreateSettings = async (): Promise<SettingsDocument> => {
  const existing = await loadExistingSettings()
  if (existing) return existing

  const document = createDocument(DEFAULT_SETTINGS, createDefaultStocks())
  await writeSettingsFile(document)
  return document
}

export async function initializeSettings(): Promise<SettingsDocument> {
  return (await loadExistingSettings()) ?? withFileLock(settingsPath(), loadOrCreateSettings)
}

export async function resetSettingsFile(): Promise<void> {
  const document = createDocument(DEFAULT_SETTINGS, createDefaultStocks())
  await withFileLock(settingsPath(), async () => {
    try {
      await loadExistingSettings()
    } catch (error) {
      if (error instanceof SchemaVersionTooNewError) throw error
    }
    await writeSettingsFile(document)
  })
}

export async function patchSettings(patch: Partial<Settings>): Promise<void> {
  await withFileLock(settingsPath(), async () => {
    const current = await loadOrCreateSettings()
    const existing = settingsFromDocument(current)
    const settings = { ...existing, ...patch }
    if (!(Object.keys(patch) as (keyof Settings)[]).some((key) => settings[key] !== existing[key])) return
    await writeSettingsFile(createDocument(settings, current.stocks))
  })
}

export async function loadStocks(): Promise<StockEntry[]> {
  return (await initializeSettings()).stocks
}

export async function replaceStocks(stocks: StockEntry[]): Promise<void> {
  const normalized = parseStocks(stocks)
  await withFileLock(settingsPath(), async () => {
    const current = await loadOrCreateSettings()
    await writeSettingsFile({ ...current, stocks: normalized })
  })
}

export async function stocksAdd(entries: StockEntry[]): Promise<number> {
  const normalized = parseStocks(entries)
  return withFileLock(settingsPath(), async () => {
    const current = await loadOrCreateSettings()
    const existingCodes = new Set(current.stocks.map((entry) => entry.code))
    const additions = normalized.filter((entry) => !existingCodes.has(entry.code))
    if (additions.length > 0) {
      await writeSettingsFile({ ...current, stocks: [...current.stocks, ...additions] })
    }
    return additions.length
  })
}

export async function stocksRemove(codes: string[]): Promise<number> {
  const codesToRemove = new Set(codes)
  if (codesToRemove.size === 0) return 0

  return withFileLock(settingsPath(), async () => {
    const current = await loadOrCreateSettings()
    const stocks = current.stocks.filter((entry) => !codesToRemove.has(entry.code))
    const removedCount = current.stocks.length - stocks.length
    if (removedCount > 0) await writeSettingsFile({ ...current, stocks })
    return removedCount
  })
}
