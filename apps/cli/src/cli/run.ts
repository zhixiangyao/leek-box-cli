import process from 'node:process'

import type { SettingsDocument } from '../settings/schema.ts'
import { t } from '../i18n/core.ts'
import { errorMessage } from '../lib/error.ts'
import { APP_VERSION } from '../lib/version.ts'
import { COMMAND_LIST } from '../navigation/registry.ts'
import { parseCli } from './args.ts'

export type StartAppParams = {
  settingsDocument?: SettingsDocument
  command?: string
}

export type StartApp = (params: StartAppParams) => Promise<void>

export type RunDependencies = {
  parseCli: typeof parseCli
  startApp: StartApp
}

const ignoreBrokenPipe = (error: NodeJS.ErrnoException): void => {
  if (error.code !== 'EPIPE') throw error
}

const printOnceIgnoringBrokenPipe = (text: string): void => {
  process.stdout.on('error', ignoreBrokenPipe)
  console.log(text)
}

export const run = async ({ parseCli, startApp }: RunDependencies): Promise<void> => {
  try {
    const { settingsDocument, helpMessage, command, showHelp, showVersion, unknownCommand } = await parseCli()
    if (unknownCommand !== undefined) {
      console.error(t('cli.unknownCommand', { command: unknownCommand }))
      console.error(t('cli.availableCommands', { commands: COMMAND_LIST.join(', ') }))
      printOnceIgnoringBrokenPipe(helpMessage)
      process.exitCode = 2
      return
    }
    if (showVersion) {
      printOnceIgnoringBrokenPipe(APP_VERSION)
      return
    }
    if (showHelp) {
      printOnceIgnoringBrokenPipe(helpMessage)
      return
    }
    await startApp({ settingsDocument, command })
  } catch (error) {
    console.error(t('app.runFailed', { error: errorMessage(error) }))
    process.exitCode = 1
  }
}
