import type {
  FiveDayPoint,
  HistoricalPoint,
  HistoricalRequest,
  IntradayPoint,
  KlineAdjustment,
  KlineGranularity,
  Quote,
  QuoteName,
} from './types.ts'
import { t } from '../i18n/core.ts'
import { parseFiveDayResponse, parseHistoricalResponse, parseIntradayResponse, parseQuoteText } from './lib/parsers.ts'
import { aggregateYearly, withRequestTiming } from './lib/tools.ts'

export const QUOTE_BATCH_SIZE = 100
export const QUOTE_BATCH_CONCURRENCY = 4

const mapWithConcurrency = async <Value, Result>(
  values: readonly Value[],
  limit: number,
  task: (value: Value) => Promise<Result>,
): Promise<Result[]> => {
  const results: Result[] = []
  let nextIndex = 0
  let stopped = false
  const workerCount = Math.max(1, Math.min(limit, values.length))
  const workers = Array.from({ length: workerCount }, async () => {
    while (!stopped && nextIndex < values.length) {
      const index = nextIndex
      nextIndex += 1
      try {
        results[index] = await task(values[index]!)
      } catch (error) {
        stopped = true
        throw error
      }
    }
  })
  await Promise.all(workers)
  return results
}

export async function fetchQuotes(codes: string[], signal?: AbortSignal): Promise<Quote[]> {
  if (codes.length === 0) return []

  return withRequestTiming(signal, async (requestSignal) => {
    const batchAbort = new AbortController()
    const batchSignal = AbortSignal.any([requestSignal, batchAbort.signal])
    const batches: string[][] = []
    for (let index = 0; index < codes.length; index += QUOTE_BATCH_SIZE) {
      batches.push(codes.slice(index, index + QUOTE_BATCH_SIZE))
    }

    try {
      const batchQuotes = await mapWithConcurrency(batches, QUOTE_BATCH_CONCURRENCY, async (batch) => {
        const response = await fetch(`https://qt.gtimg.cn/q=${batch.join(',')}`, {
          signal: batchSignal,
        })
        if (!response.ok) throw new Error(t('api.error.quote', { status: response.status }))

        const buffer = await response.arrayBuffer()
        const text = new TextDecoder('gbk').decode(buffer)
        return parseQuoteText(text, { allowEmpty: true })
      })

      const quotes = batchQuotes.flat()
      if (quotes.length === 0) throw new Error(t('api.error.noQuotes'))
      return quotes
    } catch (error) {
      batchAbort.abort()
      throw error
    }
  })
}

export async function fetchQuoteNames(codes: string[], signal?: AbortSignal): Promise<QuoteName[]> {
  const response = await fetchQuotes(codes, signal)

  return response.map((quote) => [quote.code, quote.name])
}

export async function fetchIntraday(code: string, signal?: AbortSignal): Promise<IntradayPoint[]> {
  return withRequestTiming(signal, async (requestSignal) => {
    const response = await fetch(`https://web.ifzq.gtimg.cn/appstock/app/minute/query?code=${code}`, {
      signal: requestSignal,
    })
    if (!response.ok) throw new Error(t('api.error.intraday', { status: response.status }))
    return parseIntradayResponse(await response.json(), code)
  })
}

export async function fetchFiveDay(code: string, signal?: AbortSignal): Promise<FiveDayPoint[]> {
  return withRequestTiming(signal, async (requestSignal) => {
    const response = await fetch(`https://web.ifzq.gtimg.cn/appstock/app/day/query?code=${code}`, {
      signal: requestSignal,
    })
    if (!response.ok) throw new Error(t('api.error.fiveDay', { status: response.status }))
    return parseFiveDayResponse(await response.json(), code)
  })
}

export async function fetchHistorical(code: string, request: HistoricalRequest): Promise<HistoricalPoint[]> {
  return withRequestTiming(request.signal, async (requestSignal) => {
    const granularity: KlineGranularity = request.period === 'year' ? 'month' : request.period
    const adjustment: KlineAdjustment = request.period === 'year' ? 'hfq' : 'qfq'
    const requestedBars = request.period === 'year' ? request.barCount * 12 : request.barCount
    const param = encodeURIComponent(`${code},${granularity},,,${requestedBars},${adjustment}`)
    const response = await fetch(`https://web.ifzq.gtimg.cn/appstock/app/fqkline/get?param=${param}`, {
      signal: requestSignal,
    })
    if (!response.ok) throw new Error(t('api.error.historical', { status: response.status }))

    const points = parseHistoricalResponse(await response.json(), code, granularity, adjustment)
    return (request.period === 'year' ? aggregateYearly(points) : points).slice(-request.barCount)
  })
}
