import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    host: true, // слухати не лише localhost, а й LAN IP — щоб телефон у тій самій Wi-Fi міг зайти
    proxy: {
      '/api': 'http://localhost:4000',
    },
  },
})
