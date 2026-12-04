import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  test: {
    include: ['tests/**/*.test.ts'],
    environment: 'node',
    // A guarda da demonstração lê o ambiente: um VERCEL=1 ou DEMO_SOMENTE_LEITURA=1 exportado no terminal não pode
    // fazer os testes de escrita falharem. `tests/demo.test.ts` liga o modo de propósito, com `vi.stubEnv`.
    env: { DEMO_SOMENTE_LEITURA: '', VERCEL: '' },
  },
})
