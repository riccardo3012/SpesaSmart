import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import { join } from 'node:path'

// Scrive nel service worker della build l'elenco dei file generati
// (JS, CSS, immagini importate), così vengono salvati per l'uso offline
// già alla prima visita. Vedi public/service-worker.js.
function precacheServiceWorker() {
  let outDir = 'dist'
  return {
    name: 'precache-service-worker',
    apply: 'build',
    configResolved(config) { outDir = config.build.outDir },
    writeBundle(_opzioni, bundle) {
      const percorso = join(outDir, 'service-worker.js')
      if (!existsSync(percorso)) return
      const file = Object.keys(bundle).filter(f => !f.endsWith('.map') && f !== 'index.html').sort().map(f => '/' + f)
      const versione = createHash('sha256').update(file.join('\n')).digest('hex').slice(0, 12)
      let sw = readFileSync(percorso, 'utf8')
      const prima = sw
      sw = sw.replace('const VERSIONE = "sviluppo";', `const VERSIONE = "${versione}";`)
             .replace('const FILE_APP = [];', `const FILE_APP = ${JSON.stringify(file)};`)
      if (sw === prima) throw new Error('service-worker.js: segnaposto VERSIONE/FILE_APP non trovati')
      writeFileSync(percorso, sw)
    },
  }
}

export default defineConfig({
  plugins: [react(), precacheServiceWorker()],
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
