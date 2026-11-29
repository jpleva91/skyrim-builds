import path from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Served from https://<user>.github.io/skyrim-builds/ — override with VITE_BASE for a custom domain.
export default defineConfig({
  base: process.env.VITE_BASE ?? '/skyrim-builds/',
  plugins: [react(), tailwindcss()],
  resolve: { alias: { '@': path.resolve(import.meta.dirname, './src') } },
})
