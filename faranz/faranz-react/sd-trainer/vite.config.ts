import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

// base './' keeps every asset path relative, so the built app works from faranz.com/system-design/ or anywhere else.
export default defineConfig({
  base: './',
  plugins: [react()],
  define: { 'process.env.IS_PREACT': JSON.stringify('false') },
  test: { environment: 'node' },
})
