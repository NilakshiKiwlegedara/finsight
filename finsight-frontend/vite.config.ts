import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'
export default defineConfig(({ mode, command }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_')
  if (command === 'build' && mode === 'production') {
    const origin = env.VITE_API_BASE_URL || process.env.VITE_API_BASE_URL
    if (!origin) throw new Error('Set VITE_API_BASE_URL to your HTTPS backend origin before a production build (use / only with a configured same-origin API proxy).')
    if (origin !== '/') {
      const url = new URL(origin)
      if (url.protocol !== 'https:' || url.username || url.password || url.search || url.hash
          || (url.pathname !== '/' && url.pathname !== '')
          || ['localhost', '127.0.0.1', '::1', '[::1]'].includes(url.hostname)) {
        throw new Error('VITE_API_BASE_URL must be an HTTPS backend origin without credentials, paths, or localhost.')
      }
    }
  }
  return { plugins: [react()], server: { proxy: { '/api': { target: env.VITE_API_PROXY_TARGET || 'http://localhost:8080', changeOrigin: true } } } }
})
