export type Quote = {
  code: string
  name: string
  current: number
  prevClose: number
  open: number
  high: number
  low: number
  change: number
  changePercent: number
  volume: number
  turnover: number
  turnoverRate: number
  amplitude: number
  marketCap: number
  volumeRatio: number
}

export type IntradayPoint = {
  time: string
  price: number
  volume: number
}

export type FiveDayPoint = IntradayPoint & {
  sessionDate: string
  prevClose: number
}

export type HistoricalPoint = {
  date: string
  open: number
  high: number
  low: number
  close: number
  volume: number
}

export type KlinePeriod = 'day' | 'week' | 'month' | 'year'

export type KlineGranularity = Exclude<KlinePeriod, 'year'>

export type KlineAdjustment = 'qfq' | 'hfq'

export type ChartPeriod = 'intraday' | 'five-day' | KlinePeriod

export type ChartPoint = IntradayPoint | FiveDayPoint | HistoricalPoint

export type HistoricalRequest = {
  period: KlinePeriod
  barCount: number
  signal?: AbortSignal
}

export type QuoteName = readonly [code: Quote['code'], name: Quote['name']]
