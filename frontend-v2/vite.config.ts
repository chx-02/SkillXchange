import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// v2 runs on :5174 and proxies to the existing backend on :5000,
// so no backend/CORS changes are needed.
const backend = 'http://localhost:5000'

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5174,
    strictPort: true,
    proxy: {
      '/api': backend,
      '/socket.io': { target: backend, ws: true },
    },
  },
})
