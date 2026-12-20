import { defineConfig } from 'vite'

export default defineConfig({
  logLevel: 'error',
  build: {
    target: 'esnext',
    reportCompressedSize: false,
    emptyOutDir: false,
    lib: {
      entry: 'src/index.ts',
      name: 'oxlint-plugin-comment',
      formats: ['es'],
      fileName: (format) => `index.${format}.js`,
    },
    rolldownOptions: {
      external: [/^node:/],
      output: {},
    },
  },
})
