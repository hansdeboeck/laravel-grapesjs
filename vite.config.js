import { defineConfig } from 'vite'
import { resolve } from 'node:path'

/*
 * De editor wordt als een klassiek script geladen, niet via de manifest van de app: het
 * pakket wordt in een vreemde app gepubliceerd naar public/vendor/grapesjs en moet daar
 * werken zonder dat die app iets aan zijn eigen build verandert.
 *
 * Vandaar iife en vaste bestandsnamen.
 */
export default defineConfig({
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    cssCodeSplit: false,
    lib: {
      entry: resolve(import.meta.dirname, 'resources/js/editor.js'),
      name: 'GrapesjsEditor',
      formats: ['iife'],
      fileName: () => 'editor.js',
    },
    rollupOptions: {
      output: {
        assetFileNames: 'editor.[ext]',
      },
    },
  },
})
