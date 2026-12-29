import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

function ogSiteUrlPlugin() {
  const siteUrl = (
    process.env.VITE_SITE_URL ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : process.env.VERCEL_URL
      ? `https://${process.env.VERCEL_URL}`
      : 'https://graduation-invitation.vercel.app')
  ).replace(/\/+$/, '')

  return {
    name: 'og-site-url-plugin',
    transformIndexHtml(html) {
      return html.replace(/%SITE_URL%/g, siteUrl)
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  devtools: {
    // Remove this `apply` property to enable devtools for build as well
    apply: 'serve',
  },
  plugins: [react(), tailwindcss(), ogSiteUrlPlugin()],
})
