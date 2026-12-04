import { existsSync } from 'node:fs'
import { chromium, defineConfig } from '@playwright/test'

const PORTA = 3100
const PORTA_DEMO = 3101
const SO_DEMO = /demo\.spec\.ts$/
const CI = Boolean(process.env.CI)

// Na bancada (sessão na web) o Chromium pré-instalado pode ser de outra revisão que a do
// @playwright/test. Só fora do CI, e só se o navegador padrão não existir, usamos o pré-instalado.
// No CI o workflow roda `npx playwright install --with-deps chromium`.
const NAVEGADOR_LOCAL = '/opt/pw-browsers/chromium'
const executablePath =
  !CI && !existsSync(chromium.executablePath()) && existsSync(NAVEGADOR_LOCAL) ? NAVEGADOR_LOCAL : undefined

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: CI,
  retries: CI ? 1 : 0,
  reporter: CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: `http://localhost:${PORTA}`,
    trace: 'off',
    launchOptions: { executablePath },
  },
  projects: [
    { name: 'desktop-1280', testIgnore: SO_DEMO, use: { viewport: { width: 1280, height: 800 } } },
    { name: 'celular-360', testIgnore: SO_DEMO, use: { viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true } },
    // A demonstração pública é somente leitura: o mesmo build, servido com DEMO_SOMENTE_LEITURA=1 noutra porta.
    { name: 'demo-somente-leitura', testMatch: SO_DEMO, use: { baseURL: `http://localhost:${PORTA_DEMO}`, viewport: { width: 1280, height: 800 } } },
  ],
  webServer: [
    {
      // Banco próprio do e2e, recriado a cada rodada; build de produção, como na demonstração.
      command: `node scripts/db-reset.ts && npx next build && npx next start -p ${PORTA}`,
      url: `http://localhost:${PORTA}`,
      env: { DATABASE_PATH: 'data/e2e.db' },
      reuseExistingServer: !CI,
      timeout: 180_000,
      stdout: 'ignore',
      stderr: 'pipe',
    },
    {
      // Sobe depois do primeiro (o Playwright espera cada servidor ficar pronto), então o build já existe.
      command: `node scripts/db-reset.ts && npx next start -p ${PORTA_DEMO}`,
      url: `http://localhost:${PORTA_DEMO}`,
      env: { DATABASE_PATH: 'data/e2e-demo.db', DEMO_SOMENTE_LEITURA: '1' },
      reuseExistingServer: !CI,
      timeout: 60_000,
      stdout: 'ignore',
      stderr: 'pipe',
    },
  ],
})
