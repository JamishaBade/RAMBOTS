import { defineConfig, type PreviewServer, type ViteDevServer } from 'vite'
import react from '@vitejs/plugin-react'
import { createNotesApi } from './server/api.ts'

function connectNotes(server: ViteDevServer | PreviewServer) {
  const api = createNotesApi()
  server.middlewares.use(api.handle)
  server.httpServer?.once('close', api.close)
}

export default defineConfig({
  // Pages serves the build under the repository name, including its capitalization.
  base: process.env.GITHUB_REPOSITORY && process.env.VITE_STATIC_SITE === 'true'
    ? '/' + process.env.GITHUB_REPOSITORY.split('/').at(-1) + '/'
    : '/RamCodes/',
  plugins: [react(), { name: 'rambots-notes', configureServer: connectNotes, configurePreviewServer: connectNotes }],
  build: {
    rollupOptions: {
      output: { manualChunks: { react: ['react', 'react-dom/client'] } },
    },
  },
  server: {
    host: '127.0.0.1', port: 5173, strictPort: true,
    fs: { deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/.rambots/**', '**/*.sqlite*'] },
    watch: { ignored: ['**/.rambots/**'] },
  },
})
