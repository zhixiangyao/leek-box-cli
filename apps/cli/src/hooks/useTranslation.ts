import { useMemo } from 'react'

import type { Translate, Locale } from '../i18n/types.ts'
import { createTranslator } from '../i18n/core.ts'
import { resolveLanguage } from '../i18n/locale.ts'
import { useSettingsStore } from '../stores/useSettingsStore.ts'

export function useTranslation(): { locale: Locale; t: Translate } {
  const language = useSettingsStore((state) => state.language)
  const locale = useMemo(() => resolveLanguage(language), [language])
  const t = useMemo(() => createTranslator(locale), [locale])

  return { locale, t }
}
