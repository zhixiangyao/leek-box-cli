import { useInput, useWindowSize } from 'ink'
import stringWidth from 'string-width'

import { useTheme } from '../hooks/useTheme.ts'
import { useTranslation } from '../hooks/useTranslation.ts'
import { parseYesNo } from '../lib/yesNo.ts'
import { useDialogConfirmStore } from '../stores/useDialogConfirmStore.ts'
import Dialog, { dialogContentWidth, dialogWidth } from './Dialog.tsx'
import Text from './Text.tsx'

export default function DialogConfirm() {
  const theme = useTheme()
  const { t } = useTranslation()
  const { columns } = useWindowSize()
  const config = useDialogConfirmStore((state) => state.config)
  const close = useDialogConfirmStore((state) => state.close)
  const title = config?.title
  const content = config?.content
  const isError = config?.isError ?? false
  const confirm = config?.confirm
  const hint = isError ? t('dialogConfirm.errorHint') : t('dialogConfirm.hint')
  const widest = Math.max(stringWidth(title ?? ''), dialogContentWidth(stringWidth(content ?? '')), stringWidth(hint))
  const width = dialogWidth(columns, widest)

  useInput(
    (input, key) => {
      if (key.ctrl) return
      if (key.escape && isError) close()
      else if (parseYesNo(input) === 'y') confirm?.().then(close, () => undefined)
      else if (parseYesNo(input) === 'n' && !isError) close()
    },
    { isActive: !!config },
  )

  return (
    <Dialog
      borderTopLeft={
        <Text bright color={theme.primary}>
          {title}
        </Text>
      }
      width={width}
      hint={hint}
    >
      <Text bright color={isError ? 'red' : undefined}>
        {content}
      </Text>
    </Dialog>
  )
}
