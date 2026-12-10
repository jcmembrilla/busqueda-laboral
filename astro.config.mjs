// @ts-check
import { defineConfig } from 'astro/config'
import tailwindcss from '@tailwindcss/vite'
import cloudflare from '@astrojs/cloudflare'
import sitemap from '@astrojs/sitemap'

export default defineConfig({
  output: 'server',
  adapter: cloudflare({
    imageService: 'compile',
  }),
  site: process.env.PUBLIC_SITE_URL || 'http://localhost:4321',
  integrations: [sitemap()],
  vite: {
    plugins: [tailwindcss()],
  },
})
