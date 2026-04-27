import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 6001,
    host: true, // Listen on all local IP addresses
    allowedHosts: ['qesgwks216'] // Explicitly allow your hostname
  }
})
