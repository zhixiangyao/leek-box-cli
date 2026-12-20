import process from 'node:process'
import { parseArgs } from 'node:util'

import type { Language } from '../i18n/types.ts'
import { applyLanguage, t } from '../i18n/core.ts'
import { DEFAULT_LANGUAGE } from '../i18n/locale.ts'
import { APP_NAME } from '../lib/version.ts'
import { COMMAND_REGISTRY_ENTRIES, isCommand } from '../navigation/registry.ts'
import { loadExistingSettings } from '../settings/file.ts'
import { SchemaVersionTooNewError, type SettingsDocument } from '../settings/schema.ts'

const tryLoadSettings = async (): Promise<{ document: SettingsDocument | undefined; language: Language }> => {
  try {
    const document = await loadExistingSettings()
    return { document, language: document?.language ?? DEFAULT_LANGUAGE }
  } catch (error) {
    const language = error instanceof SchemaVersionTooNewError ? error.language : undefined
    return { document: undefined, language: language ?? DEFAULT_LANGUAGE }
  }
}

export function genHelpMessage(): string {
  const commandHelp = COMMAND_REGISTRY_ENTRIES.map(
    ([command, { description }]) => `  ${command.padEnd(13)}${t(description)}`,
  ).join('\n')

  return `${t('cli.usage')}
  $ ${APP_NAME} [command]

${t('cli.commands')}
${commandHelp}

${t('cli.options')}
  -v, --version  ${t('cli.version')}
  -h, --help     ${t('cli.help')}`
}

export async function parseCli() {
  const { document: settingsDocument, language } = await tryLoadSettings()
  applyLanguage(language)
  const helpMessage = genHelpMessage()

  const { values, positionals } = parseArgs({
    args: process.argv.slice(2),
    allowPositionals: true,
    strict: false,
    options: {
      help: { type: 'boolean', short: 'h' },
      version: { type: 'boolean', short: 'v' },
    },
  })

  const [positionalCommand] = positionals
  const command = isCommand(positionalCommand) ? positionalCommand : undefined
  const unknownCommand = positionalCommand !== undefined && command === undefined ? positionalCommand : undefined

  const showHelp = values.help === true
  const showVersion = values.version === true

  return { settingsDocument, helpMessage, command, showHelp, showVersion, unknownCommand }
}
