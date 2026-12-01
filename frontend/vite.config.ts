import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Allow the Daytona preview proxy host.
export default defineConfig({
  plugins: [react()],
  // Pre-bundling separates onnxruntime from its .mjs/.wasm files and breaks it in dev.
  optimizeDeps: { exclude: ['onnxruntime-web'] },
  server: {
    host: '0.0.0.0',
    port: 5173,
    allowedHosts: true,
  },
  preview: {
    host: '0.0.0.0',
    port: 4173,
    allowedHosts: true,
  },
})
