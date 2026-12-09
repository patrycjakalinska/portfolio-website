import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'

// Inline the (small) CSS into index.html so it is not render-blocking.
function inlineCss(): Plugin {
  return {
    name: 'inline-css',
    apply: 'build',
    enforce: 'post',
    generateBundle(_, bundle) {
      const html = bundle['index.html']
      if (!html || html.type !== 'asset') return
      let src = String(html.source)
      for (const [name, chunk] of Object.entries(bundle)) {
        if (chunk.type === 'asset' && name.endsWith('.css')) {
          const re = new RegExp(`<link[^>]*href="/${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}"[^>]*>`)
          if (re.test(src)) { src = src.replace(re, `<style>${chunk.source}</style>`); delete bundle[name] }
        }
      }
      html.source = src
    },
  }
}

export default defineConfig({ plugins: [react(), inlineCss()] })
