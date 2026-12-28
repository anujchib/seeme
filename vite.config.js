import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { profile, site } from './src/content.js'

const escapeHtml = (text) =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

// Fills the page title and link preview from src/content.js, so the words live in one place.
function pageDetails() {
  const values = {
    NAME: profile.name,
    HEADLINE: profile.headline,
    DESCRIPTION: `${profile.intro} Selected projects and contact details.`,
    URL: site.url.replace(/\/+$/, ''),
  }
  return {
    name: 'page-details',
    transformIndexHtml: {
      order: 'pre',
      handler: (html) =>
        html
          .replace(/<!--[\s\S]*?-->\s*/g, '')
          .replace(/%(NAME|HEADLINE|DESCRIPTION|URL)%/g, (_, key) => escapeHtml(values[key])),
    },
  }
}

export default defineConfig({
  plugins: [pageDetails(), react(), tailwindcss()],
})
