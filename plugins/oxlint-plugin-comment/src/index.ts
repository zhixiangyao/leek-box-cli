interface CommentLocation {
  start: { line: number; column: number }
  end: { line: number; column: number }
}

interface Comment {
  value: string
  loc: CommentLocation
}

interface SourceCode {
  getAllComments(): Comment[]
}

interface RuleContext {
  sourceCode?: SourceCode
  getSourceCode?(): SourceCode
  report(descriptor: { loc: CommentLocation; messageId: keyof typeof MESSAGES }): void
}

interface Rule {
  meta: {
    type: 'problem'
    docs: { description: string }
    messages: typeof MESSAGES
    schema: []
  }
  create(context: RuleContext): { Program(): void }
}

interface Plugin {
  meta: { name: string }
  rules: Record<string, Rule>
}

const MESSAGES = {
  noComment: '禁止代码注释. 请删除注释, 把决策写入 docs/adr.',
} as const

const DIRECTIVE_PREFIXES = [
  'oxlint-disable',
  'oxlint-enable',
  'eslint-disable',
  'eslint-enable',
  '@ts-',
  '@vite-ignore',
  '@__PURE__',
  '#__PURE__',
  'prettier-ignore',
  'oxfmt-ignore',
  'region',
  'endregion',
  'c8 ignore',
  'istanbul ignore',
  'v8 ignore',
]

function normalizeComment(value: string) {
  return value
    .split('\n')
    .map((line) => line.replace(/^\s*\*?\s?/, '').trimEnd())
    .join('\n')
    .trim()
}

function isDirective(text: string) {
  return DIRECTIVE_PREFIXES.some((prefix) => text.startsWith(prefix))
}

const plugin: Plugin = {
  meta: { name: 'comment' },
  rules: {
    'no-new-comments': {
      meta: {
        type: 'problem',
        docs: { description: '禁止代码注释, 决策写入 docs/adr.' },
        messages: MESSAGES,
        schema: [],
      },
      create(context) {
        return {
          Program() {
            const sourceCode = context.sourceCode ?? context.getSourceCode?.()
            if (!sourceCode) return

            for (const comment of sourceCode.getAllComments()) {
              const text = normalizeComment(comment.value)
              if (text === '' || isDirective(text)) continue

              context.report({ loc: comment.loc, messageId: 'noComment' })
            }
          },
        }
      },
    },
  },
}

export default plugin
