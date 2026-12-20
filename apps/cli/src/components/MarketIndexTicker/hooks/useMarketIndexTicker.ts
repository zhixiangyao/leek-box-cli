import { useEffect, useState } from 'react'

import type { Quote } from '../../../api/types.ts'
import type { Row } from '../../../lib/quoteTable.ts'
import { useSettingsStore } from '../../../stores/useSettingsStore.ts'
import { INDEX_FRAME_MS, INDEX_SWITCH_MS, INDEX_TRANSITION_MS, indexSegments, typewriterSegments } from '../lib.ts'

const FRAME_COUNT = Math.round(INDEX_TRANSITION_MS / INDEX_FRAME_MS)

export function useMarketIndexTicker(indices: Quote[]): Row {
  const trendColorMode = useSettingsStore((state) => state.trendColorMode)
  const [active, setActive] = useState(0)
  const [frame, setFrame] = useState(FRAME_COUNT)
  const total = indices.length

  useEffect(() => {
    if (total <= 1) return
    const timer = setInterval(() => {
      setActive((current) => (current + 1) % total)
      setFrame(0)
    }, INDEX_SWITCH_MS)
    return () => clearInterval(timer)
  }, [total])

  const typing = frame < FRAME_COUNT
  useEffect(() => {
    if (!typing) return
    const timer = setInterval(() => setFrame((current) => Math.min(FRAME_COUNT, current + 1)), INDEX_FRAME_MS)
    return () => clearInterval(timer)
  }, [typing])

  const quote = indices[active % total]
  if (quote === undefined) return []

  return typewriterSegments(indexSegments(quote, trendColorMode), frame / FRAME_COUNT)
}
