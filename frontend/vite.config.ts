import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  test: {
    globals: true,
    // Sem isso, o Vitest roda em Node puro: sem window, document, etc.
    // Qualquer teste que use @testing-library/react precisa de jsdom.
    environment: 'jsdom',
    // Roda antes de cada arquivo de teste: liga o MSW e importa os matchers do jest-dom.
    setupFiles: [
        './src/mocks/setupMsw.ts',
        './src/shared/utils/filter-output.ts'
    ],
  },
})