import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import federation from '@originjs/vite-plugin-federation'
import path from 'path'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const isBuild = process.env.NODE_ENV === 'production' || process.argv.includes('build')

export default defineConfig({
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
      // Stub the federated module during dev so imports don't break
      ...(!isBuild ? { 'notificationCenter/NotificationCenter': path.resolve(__dirname, './src/__mocks__/notificationCenterMock.ts') } : {}),
    },
  },
  plugins: [
    react(),
    ...(isBuild
      ? [
          federation({
            name: 'reactApp',
            remotes: {
              notificationCenter: 'http://localhost:5001/assets/remoteEntry.js',
            },
            shared: ['react', 'react-dom'],
          }),
        ]
      : []),
  ],
  build: {
    target: 'esnext',
    minify: false,
    cssCodeSplit: false,
  },
  server: {
    port: 5000,
  },
})
