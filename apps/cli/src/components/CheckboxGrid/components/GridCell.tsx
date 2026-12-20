import type { ReactNode } from 'react'
import { Box, type BoxProps } from 'ink'

import { useTheme } from '../../../hooks/useTheme.ts'
import Text from '../../Text.tsx'

export function GridCellSlot(props: BoxProps & { children?: ReactNode }) {
  return <Box flexGrow={1} flexBasis={0} minWidth={0} {...props} />
}

type Props = {
  label: string
  hint?: string
  selected: boolean
  cursor: boolean
}

export default function GridCell({ label, hint, selected, cursor }: Props) {
  const theme = useTheme()

  return (
    <GridCellSlot>
      <Text inverse={cursor} wrap="truncate-end">
        <Text color={selected ? theme.primary : undefined}>
          {selected ? '[x] ' : '[ ] '}
          {label}
        </Text>
        {!!hint && <Text color="gray"> ({hint})</Text>}
      </Text>
    </GridCellSlot>
  )
}
