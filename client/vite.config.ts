import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import fs from 'fs';

// Функция для получения порта бэкенда
const getServerPort = () => {
  try {
    const portPath = path.resolve(__dirname, '../.server-port');
    if (fs.existsSync(portPath)) {
      return fs.readFileSync(portPath, 'utf-8').trim();
    }
  } catch (e) {
    console.warn('Could not read .server-port, using default 5000');
  }
  return '5000';
};

export default defineConfig({
  plugins: [react()],
  root: path.resolve(__dirname),
  server: {
    port: 3000,
    host: '0.0.0.0',
    strictPort: true,
    hmr: {
      clientPort: 443
    },
    proxy: {
      '/api': { 
        target: `http://localhost:${getServerPort()}`, 
        changeOrigin: true 
      },
      '/socket.io': { 
        target: `http://localhost:${getServerPort()}`, 
        ws: true 
      }
    }
  }
})
