import stringWidth from 'string-width'
import { expect, test } from 'vitest'

import { LOGO_LINES } from '../../src/components/AppLogo.tsx'
import { MIN_TERMINAL_COLUMNS } from '../../src/components/WindowSizeGuard.tsx'

test('Logo art 各行等宽且不超过终端宽度下限', () => {
  const widths = LOGO_LINES.map((line) => stringWidth(line))
  expect(new Set(widths).size).toBe(1)
  expect(Math.max(...widths)).toBeLessThanOrEqual(MIN_TERMINAL_COLUMNS)
})
