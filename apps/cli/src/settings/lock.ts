import { randomUUID } from 'node:crypto'
import { link, mkdir, readFile, rm, stat, writeFile } from 'node:fs/promises'
import { dirname } from 'node:path'
import process from 'node:process'
import { setTimeout } from 'node:timers/promises'

import { t } from '../i18n/core.ts'
import { isNormalObject, isProcessAlive } from '../lib/is.ts'

const LOCK_RETRY_MS = 25
const LOCK_TIMEOUT_MS = 2000
const LOCK_STALE_MS = 30_000
const LOCK_UNREADABLE_GRACE_MS = LOCK_TIMEOUT_MS / 2

const tryRemoveStaleLock = async (lockPath: string, waitedMs: number): Promise<boolean> => {
  let contents: string
  try {
    contents = await readFile(lockPath, 'utf8')
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return true
    throw error
  }

  let stale = false
  try {
    const metadata = JSON.parse(contents) as unknown
    if (
      !isNormalObject(metadata) ||
      typeof metadata['token'] !== 'string' ||
      typeof metadata['pid'] !== 'number' ||
      !Number.isInteger(metadata['pid']) ||
      metadata['pid'] <= 0 ||
      typeof metadata['createdAt'] !== 'number' ||
      !Number.isFinite(metadata['createdAt'])
    ) {
      throw new Error(t('settings.lock.invalidMetadata'))
    }
    stale = !isProcessAlive(metadata['pid']) || Date.now() - metadata['createdAt'] >= LOCK_STALE_MS
  } catch {
    try {
      const lockStat = await stat(lockPath)
      stale = Date.now() - lockStat.mtimeMs >= LOCK_TIMEOUT_MS || waitedMs >= LOCK_UNREADABLE_GRACE_MS
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') return true
      throw error
    }
  }
  if (!stale) return false

  try {
    if ((await readFile(lockPath, 'utf8')) !== contents) return false
    await rm(lockPath)
    return true
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return true
    throw error
  }
}

const publishLock = async (lockPath: string, contents: string) => {
  const temporaryPath = `${lockPath}.${process.pid}.${randomUUID()}.tmp`
  try {
    await writeFile(temporaryPath, contents, { encoding: 'utf8', flag: 'wx' })
    await link(temporaryPath, lockPath)
  } finally {
    await rm(temporaryPath, { force: true })
  }
}

export async function withFileLock<Result>(filePath: string, operation: () => Promise<Result>): Promise<Result> {
  const lockPath = `${filePath}.lock`
  const lockToken = randomUUID()
  const lockContents = JSON.stringify({ token: lockToken, pid: process.pid, createdAt: Date.now() })
  await mkdir(dirname(filePath), { recursive: true })
  const startedAt = Date.now()
  let acquired = false

  while (!acquired) {
    try {
      await publishLock(lockPath, lockContents)
      acquired = true
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error
      const waitedMs = Date.now() - startedAt
      if (await tryRemoveStaleLock(lockPath, waitedMs)) continue
      if (waitedMs >= LOCK_TIMEOUT_MS) {
        throw new Error(t('settings.lock.busy'))
      }
      await setTimeout(LOCK_RETRY_MS)
    }
  }

  let outcome: { ok: true; value: Result } | { ok: false; error: unknown }
  try {
    outcome = { ok: true, value: await operation() }
  } catch (error) {
    outcome = { ok: false, error }
  }

  let cleanupError: unknown
  try {
    if ((await readFile(lockPath, 'utf8')) === lockContents) await rm(lockPath)
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') cleanupError = error
  }

  if (!outcome.ok) throw outcome.error
  if (cleanupError) throw cleanupError
  return outcome.value
}
