import { Box } from 'ink'

import { useTheme } from '../hooks/useTheme.ts'
import Text from './Text.tsx'

export const LOGO_LINES = ['█   █▀▀ █▀▀ █▄▀   █▄▄ █▀█ ▀▄▀   █▀▀ █   █', '█▄▄ ██▄ ██▄ █ █   █▄█ █▄█ █ █   █▄▄ █▄▄ █']

type Props = {
  bright?: boolean
}

export default function AppLogo(props: Props) {
  const { bright = false } = props
  const theme = useTheme()

  return (
    <Box flexDirection="column">
      {LOGO_LINES.map((line) => (
        <Text key={line} bright={bright} color={theme.primary}>
          {line}
        </Text>
      ))}
    </Box>
  )
}
