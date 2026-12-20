import type { ReactNode } from 'react'
import { Box, useWindowSize } from 'ink'

import Card, { type CardProps } from './Card.tsx'
import StatusBar from './StatusBar.tsx'

export const DIALOG_WIDTH_RESERVE = 6

export const DIALOG_CHROME = 4

const DIALOG_CONTENT_WIDTH_CAP = 60

const DIALOG_MIN_CONTENT_WIDTH = 24

export const dialogContentWidth = (...widths: number[]): number =>
  Math.min(Math.max(0, ...widths), DIALOG_CONTENT_WIDTH_CAP)

export const dialogWidth = (columns: number, widest: number): number =>
  Math.min(Math.max(columns - 2, 1), Math.max(widest, DIALOG_MIN_CONTENT_WIDTH) + DIALOG_CHROME + DIALOG_WIDTH_RESERVE)

type Props = {
  bright?: boolean
  hint?: string
  above?: ReactNode
} & Pick<
  CardProps,
  'borderTopLeft' | 'borderTopRight' | 'borderBottomLeft' | 'borderBottomRight' | 'width' | 'children'
>

export default function Dialog(props: Props) {
  const { bright = true, hint, above } = props
  const { borderTopLeft, borderTopRight, borderBottomLeft, borderBottomRight, width, children } = props
  const { rows, columns } = useWindowSize()

  return (
    <Box
      position="absolute"
      top={0}
      left={0}
      width={columns}
      height={rows}
      flexDirection="column"
      alignItems="center"
      justifyContent="center"
    >
      {above && <Box marginBottom={1}>{above}</Box>}
      <Card
        mask
        bright={bright}
        borderTopLeft={borderTopLeft}
        borderTopRight={borderTopRight}
        borderBottomLeft={borderBottomLeft}
        borderBottomRight={borderBottomRight}
        width={width}
        footer={<StatusBar hint={hint} bright={bright} />}
      >
        {children}
      </Card>
    </Box>
  )
}
