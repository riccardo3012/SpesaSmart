import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    // host: true permette di aprire l'app anche dal telefono
    // sulla stessa rete Wi-Fi (serve per installarla come PWA)
    host: true,
    proxy: {
      '/api': {
        target: 'http://localhost:8080',
        changeOrigin: true,
      }
    }
  },
  preview: {
    port: 4173,
    host: true,
  }
})
