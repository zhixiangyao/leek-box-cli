import { expect, test } from 'vitest'

import type { MessageKey, MessageValue } from '../../../src/i18n/types.ts'
import { CATALOGS } from '../../../src/i18n/catalog/index.ts'
import { LOCALES } from '../../../src/i18n/locale.ts'

const keysOf = <T extends object>(catalog: T) => Object.keys(catalog).toSorted() as (keyof T)[]

test('三种语言的 catalog 键集合完全一致', () => {
  const canonical = keysOf(CATALOGS['zh-hans'])
  expect(keysOf(CATALOGS['zh-hant'])).toStrictEqual(canonical)
  expect(keysOf(CATALOGS['en'])).toStrictEqual(canonical)
  expect(canonical.length).toBeGreaterThan(100)
})

test('CATALOGS 覆盖全部受支持 locale', () => {
  for (const locale of LOCALES) {
    expect(keysOf(CATALOGS[locale])).toStrictEqual(keysOf(CATALOGS['zh-hans']))
  }
})

test('所有 catalog 条目非空', () => {
  for (const [locale, catalog] of Object.entries(CATALOGS)) {
    for (const [key, value] of Object.entries(catalog)) {
      if (typeof value === 'string') {
        expect(value.length, `${locale} ${key}`).toBeGreaterThan(0)
      } else if (value) {
        expect(value.one.length, `${locale} ${key}.one`).toBeGreaterThan(0)
        expect(value.other.length, `${locale} ${key}.other`).toBeGreaterThan(0)
      }
    }
  }
})

const placeholders = (value: MessageValue | undefined): string[] => {
  const templates = typeof value === 'string' ? [value] : value ? [value.one, value.other] : []
  return [
    ...new Set(templates.flatMap((template) => [...template.matchAll(/\{(\w+)\}/g)].map((match) => match[1]!))),
  ].toSorted()
}

test('同一键在各语言下的占位符集合一致', () => {
  for (const [key, value] of Object.entries(CATALOGS['zh-hans']) as [MessageKey, MessageValue][]) {
    const expected = placeholders(value)
    expect(placeholders(CATALOGS['zh-hant'][key]), `zh-hant ${key}`).toStrictEqual(expected)
    expect(placeholders(CATALOGS['en'][key]), `en ${key}`).toStrictEqual(expected)
  }
})

test('英文对需要单复数的计数文案提供两种不同形态', () => {
  let pluralKeys = 0
  for (const [key, value] of Object.entries(CATALOGS['en'])) {
    if (typeof value !== 'object') continue
    pluralKeys += 1
    expect(value.one, key).not.toBe(value.other)
  }
  expect(pluralKeys).toBeGreaterThan(0)
})

test('复数键的计数占位符命名为 count, 与形态选择的依据一致', () => {
  for (const [locale, catalog] of Object.entries(CATALOGS)) {
    for (const [key, value] of Object.entries(catalog)) {
      if (typeof value === 'string') continue
      for (const form of ['one', 'other'] as const) {
        expect(placeholders(value[form]), `${locale} ${key}.${form}`).toContain('count')
      }
    }
  }
})

test('catalog 不含全角标点, 顿号, U+3000 与 emoji', () => {
  const forbidden = /[、　！（），：；？～‘’“”]|[\u{1F300}-\u{1FAFF}]|[\u{2600}-\u{27BF}]/u

  for (const [locale, catalog] of Object.entries(CATALOGS)) {
    for (const [key, value] of Object.entries(catalog)) {
      const templates = typeof value === 'string' ? [value] : value ? [value.one, value.other] : []
      for (const template of templates) {
        expect(forbidden.test(template), `${locale} ${key}: ${template}`).toBe(false)
      }
    }
  }
})
