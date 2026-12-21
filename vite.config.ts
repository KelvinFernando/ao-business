import solid from '@solidjs/vite-plugin'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [solid()],
  server: {
    host: '0.0.0.0',
    allowedHosts: ['k12.tail7b253f.ts.net'],
  },
})
