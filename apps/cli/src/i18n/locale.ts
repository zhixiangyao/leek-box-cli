import process from 'node:process'

import type { Language, Locale } from './types.ts'

export const LOCALES = ['zh-hans', 'zh-hant', 'en'] as const

export const DEFAULT_LOCALE: Locale = 'zh-hans'

export const LANGUAGES = ['auto', ...LOCALES] as const

export const DEFAULT_LANGUAGE: Language = 'auto'

export const LOCALE_NATIVE_NAMES: Record<Locale, string> = {
  'zh-hans': '简体中文',
  'zh-hant': '繁體中文',
  en: 'English',
}

const NEUTRAL_LOCALES = ['c', 'posix']

const normalizeTag = (tag: string): string => {
  const withoutModifier = tag.split('@')[0] ?? ''
  const withoutEncoding = withoutModifier.split('.')[0] ?? ''
  return withoutEncoding.replaceAll('_', '-').toLowerCase()
}

const matchLocale = (tag: string): Locale | undefined => {
  const subtags = tag.split('-')
  const language = subtags[0]
  if (language === 'zh') {
    const traditional = subtags.some((subtag) => ['tw', 'hk', 'mo', 'hant'].includes(subtag))
    return traditional ? 'zh-hant' : 'zh-hans'
  }
  if (language === 'en') return 'en'
  return undefined
}

const localeFromEnvironment = (): Locale | undefined => {
  for (const name of ['LC_ALL', 'LC_MESSAGES', 'LANG']) {
    const raw = process.env[name]
    if (!raw) continue
    const tag = normalizeTag(raw)
    if (tag === '' || NEUTRAL_LOCALES.includes(tag)) continue
    return matchLocale(tag) ?? DEFAULT_LOCALE
  }
  return undefined
}

const localeFromIntl = (): Locale | undefined => {
  try {
    return matchLocale(normalizeTag(Intl.DateTimeFormat().resolvedOptions().locale))
  } catch {
    return undefined
  }
}

export const detectLocale = (): Locale => localeFromEnvironment() ?? localeFromIntl() ?? DEFAULT_LOCALE

export const resolveLanguage = (language: Language): Locale => (language === 'auto' ? detectLocale() : language)
