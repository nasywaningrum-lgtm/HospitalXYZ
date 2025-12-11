import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  define: {
    // Inject process.env.API_KEY for browser access
    'process.env.API_KEY': JSON.stringify(process.env.API_KEY)
  }
})