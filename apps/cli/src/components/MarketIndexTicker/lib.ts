import stringWidth from 'string-width'

import type { Quote } from '../../api/types.ts'
import type { Row } from '../../lib/quoteTable.ts'
import { formatPercent, formatPrice, formatSigned, trendColor, type TrendColorMode } from '../../lib/format.ts'

export const INDEX_SWITCH_MS = 5000

export const INDEX_TRANSITION_MS = 1000

export const INDEX_FRAME_MS = 50

export const indexSegments = (quote: Quote, trendColorMode: TrendColorMode): Row => [
  { text: `${quote.name} ` },
  {
    text: `${formatPrice(quote.current)} ${formatSigned(quote.change)} ${formatPercent(quote.changePercent)}`,
    color: trendColor(quote.changePercent, trendColorMode),
  },
]

export const typewriterSegments = (segments: Row, progress: number): Row => {
  const totalWidth = segments.reduce((sum, segment) => sum + stringWidth(segment.text), 0)
  const columns = Math.round(Math.min(Math.max(progress, 0), 1) * totalWidth)
  const revealed: Row = []
  let revealedWidth = 0

  for (const segment of segments) {
    if (revealedWidth >= columns) break
    let text = ''
    for (const character of segment.text) {
      const width = stringWidth(character)
      if (revealedWidth + width > columns) break
      text += character
      revealedWidth += width
    }
    if (text !== '') revealed.push({ ...segment, text })
  }

  const padding = totalWidth - revealedWidth
  return padding > 0 ? [...revealed, { text: ' '.repeat(padding) }] : revealed
}
