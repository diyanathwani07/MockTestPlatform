import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'

const proxyOriginFix = {
  target: 'https://mocktestplatform.onrender.com',
  changeOrigin: true,
  secure: false,
  configure: (proxy) => {
    proxy.on('proxyReq', (proxyReq) => {
      proxyReq.setHeader('origin', 'https://prepmark.vercel.app')
    })
  }
}

// https://vite.dev/config/
export default defineConfig(({ command }) => ({
  plugins: [react()],
  server: {
    host: true,
    port: 5173,
    proxy: {
      '/api': proxyOriginFix,
      '/uploads': proxyOriginFix,
      '/socket.io': {
        ...proxyOriginFix,
        ws: true,
      }
    }
  },
  define: {
    'process.env': {},
    ...(command === 'serve' ? { 'import.meta.env.VITE_API_URL': 'window.location.origin' } : {})
  },
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, './src'),
      stream: 'stream-browserify',
    }
  },
  build: {
    chunkSizeWarningLimit: 1200,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules')) {
            if (id.includes('/react/') || id.includes('/react-dom/') || id.includes('/react-router-dom/')) {
              return 'vendor-react';
            }
          }
        }
      },
      onwarn(warning, warn) {
        if (warning.code === 'EVAL' && warning.id && warning.id.includes('lottie-web')) {
          return;
        }
        warn(warning);
      }
    }
  }
}))
