import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    include: ['test/**/*.component.test.jsx'],
    pool: 'vmThreads',
    maxWorkers: 1,
    testTimeout: 15000,
  },
})
