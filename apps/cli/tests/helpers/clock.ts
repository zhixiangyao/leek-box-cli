import { plain } from './ink.tsx'

export const CLOCK_PATTERN = /\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}/

export const clockIn = (frame: string): string | undefined => plain(frame).match(CLOCK_PATTERN)?.[0]
