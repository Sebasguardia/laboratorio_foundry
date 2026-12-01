import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          '3d-engine': ['three', '@react-three/fiber', '@react-three/drei'],
          animation: ['motion', 'gsap'],
        },
      },
    },
  },
})
