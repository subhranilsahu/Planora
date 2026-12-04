import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      // Lets us write `import { x } from '@/lib/x'` instead of '../../lib/x'
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  build: {
    rollupOptions: {
      output: {
        // Big libraries get their own files: smaller app bundle, and they stay cached between releases.
        manualChunks(id) {
          if (id.includes('node_modules/@supabase')) return 'supabase'
          if (id.includes('node_modules/motion') || id.includes('node_modules/framer-motion')) return 'motion'
        },
      },
    },
  },
  // Unit tests cover pure logic (dates, recurrence, stats, search), so no browser is needed.
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
})
