import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/**/*.test.{ts,tsx}'],
    isolate: true,
    env: { FORCE_COLOR: '1' },
    setupFiles: ['./src/lib/polyfill.ts'],
    coverage: {
      provider: 'v8',
      include: ['src/**/*.{ts,tsx}'],
      exclude: ['src/api/types.ts', 'src/i18n/types.ts'],
      reporter: ['text', 'html'],
      reportsDirectory: 'coverage',
      thresholds: {
        statements: 93.5,
        branches: 87,
        functions: 97,
        lines: 95,
      },
    },
  },
})
