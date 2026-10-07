import { defineConfig, devices } from '@playwright/test';

const FRONT_URL = process.env.E2E_BASE_URL ?? 'http://localhost:5173';

export default defineConfig({
  testDir: './tests',

  // Todos os testes compartilham o mesmo banco, então um por vez
  workers: 1,
  fullyParallel: false,

  // Falha o CI se alguém esquecer um test.only
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,

  reporter: process.env.CI
      ? [['github'], ['html', { open: 'never' }]]
      : [['list'], ['html', { open: 'never' }]],

  use: {
    baseURL: FRONT_URL,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },

  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
  ],

  // Sobe o front sozinho antes dos testes
  webServer: [
    {
      // 1) Postgres + back com perfil e2e
      command:
          'docker compose -f ../e2e/docker-compose.e2e.yml down -v && docker compose -f ../e2e/docker-compose.e2e.yml up -d --wait && ./mvnw spring-boot:run -Dspring-boot.run.profiles=e2e',
      cwd: '../backend',
      url: 'http://localhost:8080/actuator/health/readiness',
      reuseExistingServer: !process.env.CI,
      timeout: 180_000,
      stdout: 'pipe',
    },
    {
      // 2) Front
      command: 'npm run dev -- --port 5173 --strictPort',
      cwd: '../frontend',
      url: FRONT_URL,
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
      env: {
        VITE_API_URL: 'http://localhost:8080',
      },
    },
  ],
});