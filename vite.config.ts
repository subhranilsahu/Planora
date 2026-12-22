import { fileURLToPath, URL } from 'node:url'
import type { Plugin } from 'vite'
import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

/**
 * main.tsx loads the app only after checking the environment, so the browser would not
 * discover those files until main has run. Listing them in the HTML downloads them side by side.
 */
function preloadApp(): Plugin {
  return {
    name: 'preload-app',
    apply: 'build',
    transformIndexHtml: {
      order: 'post',
      handler(_html, { bundle }) {
        const chunks = Object.values(bundle ?? {}).filter((file) => file.type === 'chunk')
        const app = chunks.find((chunk) => chunk.name === 'App')
        const entry = chunks.find((chunk) => chunk.isEntry)
        if (!app) return []
        return [app.fileName, ...app.imports]
          .filter((file) => file !== entry?.fileName && !entry?.imports.includes(file))
          .map((file) => ({
            tag: 'link',
            attrs: { rel: 'modulepreload', crossorigin: true, href: `/${file}` },
            injectTo: 'head' as const,
          }))
      },
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(), preloadApp()],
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
