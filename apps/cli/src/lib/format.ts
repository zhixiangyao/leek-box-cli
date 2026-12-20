import type { Locale } from '../i18n/types.ts'
import { DEFAULT_LOCALE } from '../i18n/locale.ts'
import { isPositive } from './is.ts'

export const EMPTY_VALUE = '--'

export const formatPrice = (value: number) => (isPositive(value) ? value.toFixed(2) : EMPTY_VALUE)

export const formatSigned = (value: number) => `${isPositive(value) ? '+' : ''}${value.toFixed(2)}`

export const formatPercent = (value: number) => `${isPositive(value) ? '+' : ''}${value.toFixed(2)}%`

export const TREND_COLOR_MODES = ['red-up', 'green-up'] as const

export type TrendColorMode = (typeof TREND_COLOR_MODES)[number]

export const DEFAULT_TREND_COLOR_MODE: TrendColorMode = 'red-up'

export type TrendColor = 'red' | 'green' | 'gray'

export const trendColor = (value: number, mode: TrendColorMode = DEFAULT_TREND_COLOR_MODE): TrendColor => {
  if (value === 0) return 'gray'
  const rising = isPositive(value)
  const greenOnRise = mode === 'green-up'
  return rising === greenOnRise ? 'green' : 'red'
}

type Unit = {
  min: number
  scale: number
  decimals: number
  suffix: string
}

const VOLUME_UNITS: Record<Locale, readonly Unit[]> = {
  'zh-hans': [
    { min: 10_000, scale: 1 / 10_000, decimals: 1, suffix: '万手' },
    { min: 0, scale: 1, decimals: 0, suffix: '手' },
  ],
  'zh-hant': [
    { min: 10_000, scale: 1 / 10_000, decimals: 1, suffix: '萬張' },
    { min: 0, scale: 1, decimals: 0, suffix: '張' },
  ],
  en: [
    { min: 1_000_000, scale: 1 / 1_000_000, decimals: 1, suffix: 'M lots' },
    { min: 1_000, scale: 1 / 1000, decimals: 1, suffix: 'K lots' },
    { min: 0, scale: 1, decimals: 0, suffix: ' lots' },
  ],
}

const TURNOVER_UNITS: Record<Locale, readonly Unit[]> = {
  'zh-hans': [
    { min: 10_000, scale: 1 / 10_000, decimals: 2, suffix: '亿' },
    { min: 0, scale: 1, decimals: 1, suffix: '万' },
  ],
  'zh-hant': [
    { min: 10_000, scale: 1 / 10_000, decimals: 2, suffix: '億' },
    { min: 0, scale: 1, decimals: 1, suffix: '萬' },
  ],
  en: [
    { min: 100, scale: 1 / 100, decimals: 1, suffix: 'M' },
    { min: 0, scale: 10, decimals: 1, suffix: 'K' },
  ],
}

const MARKET_CAP_UNITS: Record<Locale, readonly Unit[]> = {
  'zh-hans': [{ min: 0, scale: 1, decimals: 2, suffix: '亿' }],
  'zh-hant': [{ min: 0, scale: 1, decimals: 2, suffix: '億' }],
  en: [
    { min: 10, scale: 1 / 10, decimals: 2, suffix: 'B' },
    { min: 0, scale: 100, decimals: 1, suffix: 'M' },
  ],
}

const renderValue = (value: number, unit: Unit): string => (value * unit.scale).toFixed(unit.decimals)

const formatWithUnits = (value: number, units: readonly Unit[]): string => {
  if (!isPositive(value)) return EMPTY_VALUE
  let index = units.findIndex((candidate) => value >= candidate.min)
  if (index === -1) return EMPTY_VALUE

  while (index > 0) {
    const unit = units[index]!
    const upper = units[index - 1]!
    if (Number(renderValue(value, unit)) < Number((upper.min * unit.scale).toFixed(unit.decimals))) break
    index -= 1
  }

  const unit = units[index]!
  return `${renderValue(value, unit)}${unit.suffix}`
}

export const formatVolume = (value: number, locale: Locale = DEFAULT_LOCALE) =>
  formatWithUnits(value, VOLUME_UNITS[locale])

export const formatTurnover = (value: number, locale: Locale = DEFAULT_LOCALE) =>
  formatWithUnits(value, TURNOVER_UNITS[locale])

export const formatRate = (value: number) => (isPositive(value) ? `${value.toFixed(2)}%` : EMPTY_VALUE)

export const formatRatio = (value: number) => (isPositive(value) ? value.toFixed(2) : EMPTY_VALUE)

export const formatMarketCap = (value: number, locale: Locale = DEFAULT_LOCALE) =>
  formatWithUnits(value, MARKET_CAP_UNITS[locale])
