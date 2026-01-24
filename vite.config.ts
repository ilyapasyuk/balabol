import path from 'node:path'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    host: '0.0.0.0', // Доступ по IP адресу
    port: 5173,
    strictPort: false, // Позволяет использовать другой порт, если 5173 занят
  },
})
