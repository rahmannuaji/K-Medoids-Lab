import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// base './' agar hasil build jalan di GitHub Pages subfolder maupun lokal
export default defineConfig({
  base: './',
  plugins: [react()],
})