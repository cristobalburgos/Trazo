import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    allowedHosts: ['.preview.chatgpt.site'],
    fs: { deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/referencias/**', '**/archivo_no_usar_como_modelo/**'] },
  },
  preview: { allowedHosts: ['.preview.chatgpt.site'] },
})
