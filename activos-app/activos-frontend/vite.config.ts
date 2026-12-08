import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import path from "path";
// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
   resolve: {
        alias: {
            "@": path.resolve(import.meta.dirname, "src")
        }
    },
  server: {
    host: '0.0.0.0',
    port: 5173,
    proxy: {
        "/api": {
            target: `http://${process.env.API_HOST}:3000`,
            changeOrigin: false,
        },
        "/images": {
            target: `http://${process.env.API_HOST}:3000`,
            changeOrigin: false,
        },
    },
},}
)
