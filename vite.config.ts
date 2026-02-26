import { defineConfig } from 'vite'
import { resolve } from 'path'

export default defineConfig({
  root: 'client',
  build: {
    outDir: '../dist/public',
    emptyOutDir: true,
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'client/index.html'),
      },
    },
  },
  server: {
    host: '0.0.0.0',
    proxy: {
      '/ws': {
        target: 'ws://0.0.0.0:5000',
        ws: true,
      },
    },
  },
})