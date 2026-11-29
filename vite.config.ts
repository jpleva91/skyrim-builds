import path from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// The public address, used for canonical and social-preview URLs. Set SITE_URL when moving to a custom domain.
const SITE = (process.env.SITE_URL ?? 'https://jpleva91.github.io/skyrim-builds/').replace(/\/?$/, '/')

export default defineConfig({
  base: new URL(SITE).pathname,
  plugins: [react(), tailwindcss(), { name: 'site-url', transformIndexHtml: (html) => html.replaceAll('__SITE__', SITE) }],
  resolve: { alias: { '@': path.resolve(import.meta.dirname, './src') } },
})
