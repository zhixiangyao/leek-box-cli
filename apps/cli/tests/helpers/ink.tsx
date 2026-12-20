import { PassThrough, Writable } from 'node:stream'
import { setTimeout as delay } from 'node:timers/promises'
import { stripVTControlCharacters } from 'node:util'

import type { ReactElement } from 'react'
import { render, type Instance } from 'ink'

const DEADLINE_MS = 2000

const INPUT_TICK_MS = 10

export class CaptureOutput extends Writable {
  columns: number
  rows: number
  readonly isTTY = true
  readonly frames: string[] = []

  constructor(columns: number, rows: number) {
    super()
    this.columns = columns
    this.rows = rows
  }

  resize(columns: number, rows: number) {
    this.columns = columns
    this.rows = rows
    this.emit('resize')
  }

  override _write(chunk: Buffer | string, _encoding: BufferEncoding, callback: (error?: Error | null) => void) {
    this.frames.push(chunk.toString())
    callback()
  }
}

export const createInput = () => {
  const input = new PassThrough() as PassThrough & {
    isTTY: boolean
    setRawMode: (mode: boolean) => PassThrough
    ref: () => PassThrough
    unref: () => PassThrough
  }
  input.isTTY = true
  input.setRawMode = () => input
  input.ref = () => input
  input.unref = () => input
  return input
}

export type TestInput = ReturnType<typeof createInput>

export const renderInk = (
  element: ReactElement,
  {
    output,
    input = createInput(),
    interactive = false,
  }: { output: CaptureOutput; input?: TestInput; interactive?: boolean },
): Instance =>
  render(element, {
    stdout: output,
    stdin: input,
    stderr: new PassThrough(),
    debug: true,
    interactive,
    patchConsole: false,
  })

export const plain = (frame: string) => stripVTControlCharacters(frame)

export const unmountApp = async (instance: Instance) => {
  instance.unmount()
  await instance.waitUntilExit()
}

export const waitForFrame = async (
  output: CaptureOutput,
  after: number,
  predicate: (frame: string) => boolean,
): Promise<string> => {
  const deadline = Date.now() + DEADLINE_MS
  while (Date.now() < deadline) {
    const frame = output.frames.slice(after).findLast(predicate)
    if (frame !== undefined) return frame
    await delay(10)
  }

  throw new Error(`Timed out waiting for frame. Latest output:\n${plain(output.frames.at(-1) ?? '')}`)
}

export const waitForLatestFrame = async (
  output: CaptureOutput,
  predicate: (frame: string) => boolean,
): Promise<string> => {
  const deadline = Date.now() + DEADLINE_MS
  while (Date.now() < deadline) {
    const frame = output.frames.at(-1)
    if (frame !== undefined && predicate(frame)) return frame
    await delay(10)
  }

  throw new Error(`Timed out waiting for latest frame. Latest output:\n${plain(output.frames.at(-1) ?? '')}`)
}

export const waitForInput = () => delay(INPUT_TICK_MS)

export const waitForState = async (check: () => boolean) => {
  const deadline = Date.now() + DEADLINE_MS
  while (Date.now() < deadline) {
    if (check()) return
    await delay(10)
  }

  throw new Error('Timed out waiting for state')
}
