import { expect, test } from 'vitest'

import {
  parseFiveDayResponse,
  parseHistoricalResponse,
  parseIntradayResponse,
  parseQuoteText,
} from '../../../src/api/lib/parsers.ts'

test('parseQuoteText 在没有任何有效行情时抛错', () => {
  expect(() => parseQuoteText('garbage without quotes')).toThrow(/未查询到任何行情数据/)
  expect(parseQuoteText('garbage without quotes', { allowEmpty: true })).toStrictEqual([])
})

test('parseQuoteText 映射腾讯字段并跳过格式错误的记录', () => {
  const fields = Array<string>(50).fill('')
  fields[1] = '浦发银行'
  fields[3] = '10.25'
  fields[4] = '10.00'
  fields[5] = '10.10'
  fields[30] = '20260820150000'
  fields[31] = '0.25'
  fields[32] = '2.50'
  fields[33] = '10.30'
  fields[34] = '9.95'
  fields[36] = '12345'
  fields[37] = '6789'
  fields[38] = '1.20'
  fields[43] = '3.50'
  fields[45] = '2000'
  fields[49] = '1.10'

  const [quote] = parseQuoteText(`garbage;v_sh600000="${fields.join('~')}";`)
  expect(quote).toStrictEqual({
    code: 'sh600000',
    name: '浦发银行',
    current: 10.25,
    prevClose: 10,
    open: 10.1,
    high: 10.3,
    low: 9.95,
    change: 0.25,
    changePercent: 2.5,
    volume: 12345,
    turnover: 6789,
    turnoverRate: 1.2,
    amplitude: 3.5,
    marketCap: 2000,
    volumeRatio: 1.1,
  })
})

test('parseQuoteText 去掉腾讯名称字段里的填充空格', () => {
  const fields = (code: string, name: string) => {
    const record = Array<string>(50).fill('')
    record[1] = name
    record[3] = '3.26'
    return `v_${code}="${record.join('~')}";`
  }

  const quotes = parseQuoteText(fields('sz000002', '万  科Ａ') + fields('sz000058', '深 赛 格'))
  expect(quotes.map((quote) => quote.name)).toStrictEqual(['万科Ａ', '深赛格'])
})

test('parseQuoteText 跳过字段不足或名称为空的记录', () => {
  const shortRow = `v_sh600000="${Array<string>(10).fill('x').join('~')}"`
  const blankName = Array<string>(50).fill('')
  blankName[1] = '   '
  blankName[3] = '10.00'
  const blankNameRow = `v_sz000001="${blankName.join('~')}"`

  expect(() => parseQuoteText(`${shortRow};${blankNameRow};`)).toThrow(/未查询到任何行情数据/)
})

test('parseFiveDayResponse 对非数值昨收按 0 处理', () => {
  const points = parseFiveDayResponse(
    { data: { sh600000: { data: [{ date: '20260818', prec: null, data: ['0930 10.00 abc'] }] } } },
    'sh600000',
  )

  expect(points).toStrictEqual([{ time: '0930', price: 10, volume: 0, sessionDate: '2026-08-18', prevClose: 0 }])
})

test('parseHistoricalResponse 在复权与原始数据都缺失时返回空数组', () => {
  expect(parseHistoricalResponse({ data: { sh600000: {} } }, 'sh600000')).toStrictEqual([])
})

test('parseFiveDayResponse 按日期升序展开并附带会话元数据', () => {
  const points = parseFiveDayResponse(
    {
      data: {
        sh600000: {
          data: [
            { date: '20260819', prec: '10.10', data: ['0930 10.20 100', '0931 10.25 150'] },
            { date: '20260818', prec: '9.90', data: ['0930 9.95 100', 'bad', '1501 9.80 200'] },
          ],
        },
      },
    },
    'sh600000',
  )

  expect(points).toStrictEqual([
    { time: '0930', price: 9.95, volume: 100, sessionDate: '2026-08-18', prevClose: 9.9 },
    { time: '0930', price: 10.2, volume: 100, sessionDate: '2026-08-19', prevClose: 10.1 },
    { time: '0931', price: 10.25, volume: 150, sessionDate: '2026-08-19', prevClose: 10.1 },
  ])
})

test('parseFiveDayResponse 跳过日期格式非法的会话, 缺失数据返回空数组', () => {
  expect(
    parseFiveDayResponse(
      { data: { sh600000: { data: [{ date: '2026-08-18', prec: '9.9', data: ['0930 10.00 100'] }] } } },
      'sh600000',
    ),
  ).toStrictEqual([])
  expect(parseFiveDayResponse({}, 'sh600000')).toStrictEqual([])
})

test('parseHistoricalResponse 解析复权 K 线并过滤非法行', () => {
  const points = parseHistoricalResponse(
    {
      data: {
        sh600000: {
          qfqday: [
            ['2026-08-18', '10.00', '10.20', '10.30', '9.90', '12345'],
            ['2026-08-19', '10.20', '0', '10.40', '10.10', '6789'],
            ['bad-date', '10.20', '10.30', '10.40', '10.10', '100'],
            'not-an-array',
          ],
        },
      },
    },
    'sh600000',
  )

  expect(points).toStrictEqual([{ date: '2026-08-18', open: 10, close: 10.2, high: 10.3, low: 9.9, volume: 12_345 }])
})

test('parseHistoricalResponse 在复权数据为空时回退到原始粒度数据', () => {
  const points = parseHistoricalResponse(
    {
      data: {
        sh600000: {
          qfqday: [],
          day: [['2026-08-18', '10.00', '10.20', '10.30', '9.90', '-5']],
        },
      },
    },
    'sh600000',
  )

  expect(points).toStrictEqual([{ date: '2026-08-18', open: 10, close: 10.2, high: 10.3, low: 9.9, volume: 0 }])
})

test('parseQuoteText 将行情中的非法数值归一为 0', () => {
  const fields = Array<string>(50).fill('')
  fields[1] = 'TestStock'
  fields[3] = 'not-a-number'
  fields[4] = 'NaN'
  fields[5] = '10.5'
  fields[33] = '12.0'
  fields[34] = '9.5'

  const [quote] = parseQuoteText(`v_sh600000="${fields.join('~')}";`)

  expect(quote).toMatchObject({
    code: 'sh600000',
    name: 'TestStock',
    current: 0,
    prevClose: 0,
    open: 10.5,
    high: 12,
    low: 9.5,
    volume: 0,
    turnover: 0,
  })
})

test('parseIntradayResponse 过滤格式错误和收盘后的数据点', () => {
  const points = parseIntradayResponse(
    {
      data: {
        sh600000: {
          data: {
            data: [
              '0930 10.00 100 1000',
              '1260 10.10 200 2000',
              '1500 10.20 300 3000',
              '1501 10.30 400 4000',
              '0930 abc 100',
              '0931 -1 100',
              '0915 10.15 abc',
              'bad',
              42,
            ],
          },
        },
      },
    },
    'sh600000',
  )

  expect(points).toStrictEqual([
    { time: '0930', price: 10, volume: 100 },
    { time: '1500', price: 10.2, volume: 300 },
    { time: '0915', price: 10.15, volume: 0 },
  ])
  expect(parseIntradayResponse({}, 'sh600000')).toStrictEqual([])
})

test('parseIntradayResponse 缺失嵌套数据时返回空数组', () => {
  expect(parseIntradayResponse({ data: { sh600000: { data: {} } } }, 'sh600000')).toStrictEqual([])
  expect(parseIntradayResponse({ data: { sz000001: { data: { data: [] } } } }, 'sh600000')).toStrictEqual([])
})

test('parseFiveDayResponse 只保留最近五个交易日', () => {
  const sessions = Array.from({ length: 6 }, (_, index) => {
    const day = String(15 + index).padStart(2, '0')
    return { date: `202608${day}`, prec: '10', data: [`0930 ${index + 1} 100`] }
  })

  const points = parseFiveDayResponse({ data: { sh600000: { data: sessions } } }, 'sh600000')

  expect(points.map((point) => point.sessionDate)).toStrictEqual([
    '2026-08-16',
    '2026-08-17',
    '2026-08-18',
    '2026-08-19',
    '2026-08-20',
  ])
})

test('parseHistoricalResponse 按指定的复权方式和 K 线粒度读取数据', () => {
  const points = parseHistoricalResponse(
    {
      data: {
        sh600000: {
          hfqmonth: [['2026-08-01', '10', '11', '12', '9', '1000']],
          qfqmonth: [['2026-08-01', '20', '21', '22', '19', '2000']],
        },
      },
    },
    'sh600000',
    'month',
    'hfq',
  )

  expect(points).toStrictEqual([{ date: '2026-08-01', open: 10, close: 11, high: 12, low: 9, volume: 1000 }])
})
