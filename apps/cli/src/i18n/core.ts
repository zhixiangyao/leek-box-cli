import type { MessageKey, MessageParams, Translate, Locale, Language } from './types.ts'
import { CATALOGS } from './catalog/index.ts'
import { DEFAULT_LOCALE, resolveLanguage } from './locale.ts'

const PLACEHOLDER = /\{(\w+)\}/g

const interpolate = (template: string, params?: MessageParams): string => {
  if (params === undefined) return template
  return template.replace(PLACEHOLDER, (match, name: string) => {
    const value = params[name]
    return value === undefined ? match : String(value)
  })
}

const pluralForm = (params?: MessageParams): 'one' | 'other' => (params?.['count'] === 1 ? 'one' : 'other')

const translateWith = (locale: Locale, key: MessageKey, params?: MessageParams): string => {
  const value = CATALOGS[locale][key] ?? CATALOGS[DEFAULT_LOCALE][key]
  if (value === undefined) return key
  const template = typeof value === 'string' ? value : (value[pluralForm(params)] ?? value.other)
  return interpolate(template, params)
}

let activeLocale: Locale = DEFAULT_LOCALE

export const getActiveLocale = (): Locale => activeLocale

export const setActiveLocale = (locale: Locale): void => {
  activeLocale = locale
}

export const applyLanguage = (language: Language): Locale => {
  activeLocale = resolveLanguage(language)
  return activeLocale
}

export const createTranslator = (locale: Locale): Translate => {
  return (key, params) => translateWith(locale, key, params)
}

export const t: Translate = (key, params) => translateWith(activeLocale, key, params)
