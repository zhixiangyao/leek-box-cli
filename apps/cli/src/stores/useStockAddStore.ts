import { create } from 'zustand'

import type { Quote } from '../api/types.ts'
import { fetchQuotes } from '../api/index.ts'
import { normalizeCode } from '../api/lib/tools.ts'
import { t } from '../i18n/core.ts'
import { errorMessage } from '../lib/error.ts'
import { parseYesNo, yesNoErrorMessage } from '../lib/yesNo.ts'
import { stocksAdd } from '../settings/file.ts'

export const MAX_STOCK_ADD_CODES = 50

type StockAddCandidate = Pick<Quote, 'code' | 'name' | 'current'>

export type StockAddStep =
  | { type: 'input-code' }
  | { type: 'checking'; codes: string[] }
  | { type: 'confirm'; entries: StockAddCandidate[] }
  | { type: 'saving'; entries: StockAddCandidate[] }
  | { type: 'already-exists'; entries: StockAddCandidate[] }
  | { type: 'done'; message: string }
  | { type: 'error'; message: string }

const isAddInputStep = (step: StockAddStep): step is Extract<StockAddStep, { type: 'input-code' }> =>
  step.type === 'input-code'

const isAddConfirmStep = (step: StockAddStep): step is Extract<StockAddStep, { type: 'confirm' }> =>
  step.type === 'confirm'

export const isAddResultStep = (
  step: StockAddStep,
): step is Extract<StockAddStep, { type: 'already-exists' | 'done' | 'error' }> =>
  ['already-exists', 'done', 'error'].includes(step.type)

type InputState = { error: string | undefined; resetToken: number }

type StockAddState = {
  step: StockAddStep
  codeInput: InputState
  confirmInput: InputState
  reset: () => void
  handleCodeInput: (input: string) => Promise<void>
  handleConfirm: (answer: string) => Promise<void>
}

export type StockAddDependencies = {
  stocksAdd: typeof stocksAdd
  fetchQuotes: typeof fetchQuotes
  normalizeCode: typeof normalizeCode
  now: () => string
}

const defaultDependencies: StockAddDependencies = {
  stocksAdd,
  fetchQuotes,
  normalizeCode,
  now: () => new Date().toISOString(),
}

const FRESH_INPUT: InputState = { error: undefined, resetToken: 0 }

export function createStockAddStore(dependencies: StockAddDependencies = defaultDependencies) {
  let generation = 0
  const isStale = (value: number) => value !== generation

  return create<StockAddState>()((set, get) => {
    const rejectCodeInput = () =>
      set((state) => ({
        codeInput: { error: t('stockAdd.invalidCode'), resetToken: state.codeInput.resetToken + 1 },
      }))

    return {
      step: { type: 'input-code' },
      codeInput: FRESH_INPUT,
      confirmInput: FRESH_INPUT,
      reset: () => {
        generation += 1
        set({ step: { type: 'input-code' }, codeInput: FRESH_INPUT, confirmInput: FRESH_INPUT })
      },
      handleCodeInput: async (input: string) => {
        if (!isAddInputStep(get().step)) return
        const currentGeneration = generation
        const rawCodes = input.split(',').map((value) => value.trim())
        if (rawCodes.length === 0 || rawCodes.some((value) => value === '')) {
          rejectCodeInput()
          return
        }

        const normalizedCodes = rawCodes.map((value) => dependencies.normalizeCode(value))
        if (normalizedCodes.some((code) => code === undefined)) {
          rejectCodeInput()
          return
        }
        const codes = [...new Set(normalizedCodes)] as string[]
        if (codes.length > MAX_STOCK_ADD_CODES) {
          set((state) => ({
            codeInput: {
              error: t('stockAdd.tooManyCodes', { max: MAX_STOCK_ADD_CODES }),
              resetToken: state.codeInput.resetToken + 1,
            },
          }))
          return
        }

        set((state) => ({ codeInput: { error: undefined, resetToken: state.codeInput.resetToken + 1 } }))
        set({ step: { type: 'checking', codes } })

        try {
          const quotes = await dependencies.fetchQuotes(codes)
          if (isStale(currentGeneration)) return
          const quotesByCode = new Map(quotes.map((quote) => [quote.code, quote]))
          const missingCodes = codes.filter((code) => !quotesByCode.has(code))
          if (missingCodes.length > 0) {
            set({ step: { type: 'error', message: t('stockAdd.missingCodes', { codes: missingCodes.join(', ') }) } })
            return
          }

          const entries = codes.map((code) => {
            const quote = quotesByCode.get(code)!
            return { code, name: quote.name, current: quote.current }
          })
          set({ step: { type: 'confirm', entries } })
        } catch (error) {
          if (!isStale(currentGeneration)) set({ step: { type: 'error', message: errorMessage(error) } })
        }
      },
      handleConfirm: async (answer: string) => {
        const confirmation = parseYesNo(answer)
        if (!confirmation) {
          set((state) => ({
            confirmInput: { error: yesNoErrorMessage(), resetToken: state.confirmInput.resetToken + 1 },
          }))
          return
        }
        set((state) => ({ confirmInput: { error: undefined, resetToken: state.confirmInput.resetToken + 1 } }))
        if (confirmation === 'n') {
          set({ step: { type: 'done', message: t('stockAdd.cancelled') } })
          return
        }

        const currentGeneration = generation
        const current = get().step
        if (!isAddConfirmStep(current)) return
        set({ step: { type: 'saving', entries: current.entries } })
        try {
          const addedAt = dependencies.now()
          const addedCount = await dependencies.stocksAdd(
            current.entries.map((entry) => ({ code: entry.code, addedAt })),
          )
          if (isStale(currentGeneration)) return
          if (addedCount === 0) {
            set({ step: { type: 'already-exists', entries: current.entries } })
            return
          }

          const existingCount = current.entries.length - addedCount
          set({
            step: {
              type: 'done',
              message: t('stockAdd.done', { count: addedCount, existing: existingCount }),
            },
          })
        } catch (error) {
          if (!isStale(currentGeneration)) {
            set({ step: { type: 'error', message: t('stockAdd.writeFailed', { error: errorMessage(error) }) } })
          }
        }
      },
    }
  })
}

export const useStockAddStore = createStockAddStore()
