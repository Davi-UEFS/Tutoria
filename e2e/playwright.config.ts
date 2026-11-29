import { defineConfig, devices } from '@playwright/test';
import { fileURLToPath } from 'node:url';
import { API_URL, FRONTEND_URL } from './support/ambiente.js';

const mavenWrapper = process.platform === 'win32'
    ? 'mvnw.cmd'
    : './mvnw';

export default defineConfig({
  testDir: './tests',
  globalTeardown: './support/limpar-fotos.ts',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 1 : undefined,
  timeout: 30_000,
  globalTimeout: process.env.CI ? 40 * 60_000 : undefined,
  expect: { timeout: 10_000 },
  reporter: [
    [process.env.CI ? 'github' : 'list'],
    ['html', { open: 'never' }],
  ],
  outputDir: './test-results',
  use: {
    baseURL: FRONTEND_URL,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'mobile',
      use: { ...devices['Pixel 7'] },
    },
  ],
  webServer: [
    {
      name: 'Backend e2e',
      command: `${mavenWrapper} -B spring-boot:run -Dspring-boot.run.profiles=e2e > ../e2e/.logs/backend.log 2>&1`,
      cwd: fileURLToPath(new URL('../backend', import.meta.url)),
      url: `${API_URL}/actuator/health/readiness`,
      timeout: 180_000,
      reuseExistingServer: false,
      gracefulShutdown: { signal: 'SIGTERM', timeout: 15_000 },
    },
    {
      name: 'Frontend e2e',
      command: 'npm run dev -- --host 127.0.0.1 --port 5174 --strictPort > ../e2e/.logs/frontend.log 2>&1',
      cwd: fileURLToPath(new URL('../frontend', import.meta.url)),
      env: { VITE_API_URL: API_URL, BROWSER: 'none' },
      url: `${FRONTEND_URL}/login`,
      timeout: 60_000,
      reuseExistingServer: false,
      gracefulShutdown: { signal: 'SIGTERM', timeout: 10_000 },
    },
  ],
});
