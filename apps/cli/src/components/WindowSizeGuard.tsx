import type { ReactNode } from 'react'
import { Box, useWindowSize } from 'ink'

import { useTranslation } from '../hooks/useTranslation.ts'
import { LOCALES } from '../i18n/locale.ts'
import { stockListColumns, tableWidth } from '../lib/quoteTable.ts'
import Text from './Text.tsx'

export const TABLE_CHROME = 4

export const MIN_TERMINAL_ROWS = 26

export const MIN_TERMINAL_COLUMNS =
  Math.max(...LOCALES.map((locale) => tableWidth(stockListColumns(locale)))) + TABLE_CHROME

type Props = {
  children: ReactNode
}

export default function WindowSizeGuard({ children }: Props) {
  const { columns, rows } = useWindowSize()
  const { t } = useTranslation()
  const widthOk = columns >= MIN_TERMINAL_COLUMNS
  const heightOk = rows >= MIN_TERMINAL_ROWS

  if (widthOk && heightOk) {
    return (
      <Box width={columns} height={rows} flexDirection="column">
        {children}
      </Box>
    )
  }

  return (
    <Box width={columns} height={rows} flexDirection="column" alignItems="center" justifyContent="center">
      <Box>
        <Text color="yellow">{t('windowGuard.tooSmall')}</Text>
      </Box>
      <Box>
        <Text color={widthOk ? 'green' : 'red'}>{t('windowGuard.width', { value: columns })}</Text>
        <Text> </Text>
        <Text color={heightOk ? 'green' : 'red'}>{t('windowGuard.height', { value: rows })}</Text>
      </Box>

      <Box height={1} />

      <Box>
        <Text color="gray">{t('windowGuard.required')}</Text>
      </Box>
      <Box>
        <Text>{t('windowGuard.width', { value: MIN_TERMINAL_COLUMNS })}</Text>
        <Text> </Text>
        <Text>{t('windowGuard.height', { value: MIN_TERMINAL_ROWS })}</Text>
      </Box>
    </Box>
  )
}
