import { defineConfig } from 'vitest/config'
import path from 'node:path'

export default defineConfig({
  test: {
    include: ['src/**/*.test.ts', 'scripts/**/*.test.ts'],
    environment: 'node',
    env: { DATABASE_URL: 'file:./vitest.db', SESSION_SECRET: 'vitest-only-secret-0123456789abcdef' },
    globalSetup: ['./scripts/vitest-setup.ts'],
    fileParallelism: false,
  },
  resolve: { alias: { '@': path.resolve(import.meta.dirname, 'src') } },
})
