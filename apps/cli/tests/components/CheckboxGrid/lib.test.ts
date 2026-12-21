import { expect, test } from 'vitest'

import {
  clampCursor,
  gridColumnCount,
  nextCursor,
  rowWindow,
  scrollForCursor,
  toGridRows,
} from '../../../src/components/CheckboxGrid/lib.ts'
import { TABLE_CHROME } from '../../../src/components/WindowSizeGuard.tsx'

test('toGridRows 行优先切分, 末行可不足列数', () => {
  expect(toGridRows([1, 2, 3, 4, 5], 3)).toStrictEqual([
    [1, 2, 3],
    [4, 5],
  ])
  expect(toGridRows([1, 2, 3, 4, 5, 6], 3)).toStrictEqual([
    [1, 2, 3],
    [4, 5, 6],
  ])
  expect(toGridRows([], 3)).toStrictEqual([])
})

test('clampCursor 把下标钳制到有效范围, 空列表取 0', () => {
  expect(clampCursor(2, 5)).toBe(2)
  expect(clampCursor(-1, 5)).toBe(0)
  expect(clampCursor(99, 5)).toBe(4)
  expect(clampCursor(0, 0)).toBe(0)
})

test('nextCursor 在网格内移动, 边界处保持不动', () => {
  expect(nextCursor(0, 5, 'right', 3)).toBe(1)
  expect(nextCursor(2, 5, 'right', 3)).toBe(2)
  expect(nextCursor(4, 5, 'right', 3)).toBe(4)
  expect(nextCursor(4, 5, 'left', 3)).toBe(3)
  expect(nextCursor(3, 5, 'left', 3)).toBe(3)
  expect(nextCursor(0, 5, 'down', 3)).toBe(3)
  expect(nextCursor(3, 5, 'down', 3)).toBe(3)
  expect(nextCursor(2, 5, 'down', 3)).toBe(2)
  expect(nextCursor(4, 5, 'up', 3)).toBe(1)
  expect(nextCursor(1, 5, 'up', 3)).toBe(1)
  expect(nextCursor(0, 0, 'down', 3)).toBe(0)
})

test('nextCursor 的纵向步进跟随列数', () => {
  expect(nextCursor(0, 6, 'down', 2)).toBe(2)
  expect(nextCursor(2, 6, 'up', 2)).toBe(0)
  expect(nextCursor(1, 6, 'right', 2)).toBe(1)
  expect(nextCursor(5, 6, 'down', 2)).toBe(5)
})

test('scrollForCursor 使光标行保持在可视窗口内', () => {
  expect(scrollForCursor(0, 10, 5, 3, 3)).toBe(0)
  expect(scrollForCursor(27, 10, 0, 3, 3)).toBe(7)
  expect(scrollForCursor(12, 10, 2, 3, 3)).toBe(2)
  expect(scrollForCursor(9, 10, 5, 3, 3)).toBe(3)
  expect(scrollForCursor(0, 2, 0, 3, 3)).toBe(0)
})

test('scrollForCursor 按新列数重新定位光标行', () => {
  expect(scrollForCursor(11, 6, 0, 3, 6)).toBe(0)
  expect(scrollForCursor(11, 6, 0, 3, 2)).toBe(3)
})

test('rowWindow 将窗口起点钳制在有效范围内', () => {
  expect(rowWindow(3, 10, 5)).toStrictEqual({ start: 0, end: 3 })
  expect(rowWindow(10, 99, 3)).toStrictEqual({ start: 7, end: 10 })
  expect(rowWindow(10, 4, 3)).toStrictEqual({ start: 4, end: 7 })
  expect(rowWindow(0, 0, 5)).toStrictEqual({ start: 0, end: 0 })
})

const GAP = 2

test('gridColumnCount 按内容区宽度放下尽可能多的最小单元格', () => {
  expect(gridColumnCount(80 - TABLE_CHROME, GAP)).toBe(3)
  expect(gridColumnCount(79 - TABLE_CHROME, GAP)).toBe(2)
  expect(gridColumnCount(119 - TABLE_CHROME, GAP)).toBe(4)
  expect(gridColumnCount(140 - TABLE_CHROME, GAP)).toBe(5)
  expect(gridColumnCount(164 - TABLE_CHROME, GAP)).toBe(6)
})

test('gridColumnCount 把列间距计入每格宽度', () => {
  expect(gridColumnCount(140 - TABLE_CHROME, 2)).toBe(5)
  expect(gridColumnCount(140 - TABLE_CHROME, 12)).toBe(4)
})

test('gridColumnCount 将列数钳制在上下限内', () => {
  expect(gridColumnCount(0 - TABLE_CHROME, GAP)).toBe(2)
  expect(gridColumnCount(40 - TABLE_CHROME, GAP)).toBe(2)
  expect(gridColumnCount(400 - TABLE_CHROME, GAP)).toBe(8)
})
