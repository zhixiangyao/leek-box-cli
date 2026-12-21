import { type ReactNode } from 'react'

import { useWindowSize } from 'ink'

import ActionResult from '../../components/ActionResult.tsx'
import Card from '../../components/Card.tsx'
import StatusBar from '../../components/StatusBar.tsx'
import Text from '../../components/Text.tsx'
import TextInput from '../../components/TextInput.tsx'
import { useOverlayOpen } from '../../hooks/useOverlayOpen.ts'
import { useTheme } from '../../hooks/useTheme.ts'
import { useTranslation } from '../../hooks/useTranslation.ts'
import { formatPrice } from '../../lib/format.ts'
import { isAddResultStep } from '../../stores/useStockAddStore.ts'
import { useStockAdd } from './hooks/useStockAdd.ts'

export default function StockAdd() {
  const { rows } = useWindowSize()
  const overlayOpen = useOverlayOpen()
  const theme = useTheme()
  const { t } = useTranslation()
  const { step, codeInput, confirmInput, handleCodeInput, handleConfirm, handleSubmit } = useStockAdd()
  const candidateRows = Math.max(1, rows - 9)
  let content: ReactNode

  if (isAddResultStep(step)) {
    const tone = step.type === 'already-exists' ? 'warning' : step.type === 'done' ? 'success' : 'error'
    const msg =
      step.type === 'already-exists'
        ? t('stockAdd.alreadyExists', {
            entries: step.entries.map((entry) => `${entry.name} (${entry.code})`).join(', '),
          })
        : step.message
    content = <ActionResult tone={tone} msg={msg} isActive={!overlayOpen.open} onSubmit={handleSubmit} />
  } else {
    switch (step.type) {
      case 'input-code': {
        content = (
          <>
            {codeInput.error && <Text color="red">{codeInput.error}</Text>}
            <TextInput
              key={`code-${codeInput.resetToken}`}
              prompt={t('stockAdd.codePrompt')}
              placeholder={<Text color="gray">{t('stockAdd.codePlaceholder')}</Text>}
              isActive={!overlayOpen.open}
              onSubmit={handleCodeInput}
            />
          </>
        )
        break
      }

      case 'checking': {
        content = <Text color="cyan">{t('stockAdd.checking', { codes: step.codes.join(', ') })}</Text>
        break
      }

      case 'confirm': {
        const visibleEntries = step.entries.slice(0, candidateRows)
        const remainingCount = step.entries.length - visibleEntries.length
        content = (
          <>
            <Text color="cyan">{t('stockAdd.found')}</Text>
            {visibleEntries.map((entry) => (
              <Text key={entry.code}>
                {t('stockAdd.candidate', {
                  name: entry.name,
                  code: entry.code,
                  price: formatPrice(entry.current),
                })}
              </Text>
            ))}
            {remainingCount > 0 && <Text color="gray">{t('stockAdd.moreCandidates', { count: remainingCount })}</Text>}
            {confirmInput.error && <Text color="red">{confirmInput.error}</Text>}
            <TextInput
              key={`confirm-${confirmInput.resetToken}`}
              prompt={t('stockAdd.confirmPrompt')}
              isActive={!overlayOpen.open}
              onSubmit={handleConfirm}
            />
          </>
        )
        break
      }

      case 'saving': {
        content = <Text color="cyan">{t('stockAdd.saving', { count: step.entries.length })}</Text>
        break
      }
    }
  }

  return (
    <Card
      full
      bright={!overlayOpen.open}
      borderTopLeft={<Text color={theme.primary}>{t('command.stockAdd.title')}</Text>}
      footer={<StatusBar showClock hint={t('command.stockAdd.hint')} bright={!overlayOpen.open} />}
    >
      {content}
    </Card>
  )
}
