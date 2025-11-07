import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  return {
    define: {
      'process.env.API_KEY': JSON.stringify(env.API_KEY)
    },
    plugins: [react()],
    server: {
      host: '0.0.0.0',
      hmr: {
        // This is necessary for HMR to work correctly in Replit
        clientPort: 443,
      },
      // This setting allows requests from any Replit preview URL.
      allowedHosts: ['.replit.dev']
    },
  }
})