import { Box, Text } from 'ink'
import { createElement, type ComponentProps, type ComponentType } from 'react'
import { expect, test } from 'vitest'

import Card from '../../src/components/Card.tsx'
import { assertFrameSize } from '../helpers/app.tsx'
import { CaptureOutput, plain, renderInk, unmountApp, waitForFrame } from '../helpers/ink.tsx'

const TestCard = Card as ComponentType<Omit<ComponentProps<typeof Card>, 'children'>>

test('Card full 占满给定尺寸的父盒而非显式尺寸', async () => {
  const columns = 41
  const rows = 9
  const output = new CaptureOutput(columns, rows)
  const instance = renderInk(
    createElement(
      Box,
      { width: columns, height: rows },
      createElement(
        TestCard,
        {
          full: true,
          width: 7,
          height: 3,
        },
        createElement(Text, null, 'content'),
      ),
    ),
    { output },
  )

  try {
    const frame = await waitForFrame(output, 0, (candidate) => plain(candidate).includes('content'))
    assertFrameSize(frame, columns, rows)
  } finally {
    await unmountApp(instance)
  }
})

test('Card borderTopCenter 落在上边框行并水平居中', async () => {
  const columns = 41
  const rows = 9
  const output = new CaptureOutput(columns, rows)
  const instance = renderInk(
    createElement(
      Box,
      { width: columns, height: rows },
      createElement(
        TestCard,
        {
          full: true,
          borderTopLeft: createElement(Text, { color: 'green' }, 'TITLE'),
          borderTopCenter: createElement(Text, { color: 'cyan' }, 'CENTER'),
          borderTopRight: createElement(Text, { color: 'yellow' }, 'RIGHT'),
        },
        createElement(Text, null, 'content'),
      ),
    ),
    { output },
  )

  try {
    const frame = await waitForFrame(output, 0, (candidate) => plain(candidate).includes('CENTER'))
    const top = plain(frame).split('\n')[0]!
    expect(top).toContain('TITLE')
    expect(top).toContain('CENTER')
    expect(top).toContain('RIGHT')
    const start = top.indexOf('CENTER')
    expect(start).toBe(Math.floor((columns - 'CENTER'.length) / 2))
    assertFrameSize(frame, columns, rows)
  } finally {
    await unmountApp(instance)
  }
})

test('Card 四个角标分别落在上下边框行', async () => {
  const columns = 41
  const rows = 9
  const output = new CaptureOutput(columns, rows)
  const instance = renderInk(
    createElement(
      Box,
      { width: columns, height: rows },
      createElement(
        TestCard,
        {
          full: true,
          borderTopLeft: createElement(Text, null, 'TL'),
          borderTopRight: createElement(Text, null, 'TR'),
          borderBottomLeft: createElement(Text, null, 'BL'),
          borderBottomRight: createElement(Text, null, 'BR'),
        },
        createElement(Text, null, 'content'),
      ),
    ),
    { output },
  )

  try {
    const frame = await waitForFrame(output, 0, (candidate) => plain(candidate).includes('BL'))
    const lines = plain(frame).split('\n')
    expect(lines[0]).toContain('TL')
    expect(lines[0]).toContain('TR')
    expect(lines.at(-1)).toContain('BL')
    expect(lines.at(-1)).toContain('BR')
    assertFrameSize(frame, columns, rows)
  } finally {
    await unmountApp(instance)
  }
})

test('Card borderTopCenter 过宽时被四角压住 (四角排在中段之后绘制)', async () => {
  const columns = 41
  const rows = 9
  const output = new CaptureOutput(columns, rows)
  const instance = renderInk(
    createElement(
      Box,
      { width: columns, height: rows },
      createElement(
        TestCard,
        {
          full: true,
          borderTopLeft: createElement(Text, null, 'TITLE'),
          borderTopCenter: createElement(Text, null, 'C'.repeat(columns * 2)),
          borderTopRight: createElement(Text, null, 'RIGHT'),
        },
        createElement(Text, null, 'content'),
      ),
    ),
    { output },
  )

  try {
    const frame = await waitForFrame(output, 0, (candidate) => plain(candidate).includes('TITLE'))
    const top = plain(frame).split('\n')[0]!
    expect(top).toContain('TITLE')
    expect(top).toContain('RIGHT')
    expect(top.indexOf('TITLE')).toBeLessThan(top.indexOf('RIGHT'))
    assertFrameSize(frame, columns, rows)
  } finally {
    await unmountApp(instance)
  }
})
