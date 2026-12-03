import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vite'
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
})
