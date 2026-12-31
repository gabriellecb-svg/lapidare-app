import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // O leitor de fotos procura o idioma pelo nome exato do arquivo
  build: { rollupOptions: { output: { assetFileNames: a => (a.names?.some(n => n.endsWith('.traineddata.gz')) ? 'assets/[name][extname]' : 'assets/[name]-[hash][extname]') } } },
})
