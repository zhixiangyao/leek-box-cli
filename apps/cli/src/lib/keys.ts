import type { Key } from 'ink'

export type CursorDirection = 'left' | 'right' | 'up' | 'down'

export type ArrowFlags = Pick<Key, 'upArrow' | 'downArrow' | 'leftArrow' | 'rightArrow'>

const VIM_DIRECTIONS: Record<string, CursorDirection> = { h: 'left', j: 'down', k: 'up', l: 'right' }

export function keyDirection(input: string, key: ArrowFlags): CursorDirection | undefined {
  if (key.leftArrow) return 'left'
  if (key.rightArrow) return 'right'
  if (key.upArrow) return 'up'
  if (key.downArrow) return 'down'
  return VIM_DIRECTIONS[input]
}
