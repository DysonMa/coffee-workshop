import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { defineConfig } from '@playwright/test';

const testDirectory = mkdtempSync(join(tmpdir(), 'coffee-journey-e2e-'));
process.env.E2E_TEST_DIRECTORY = testDirectory;

export default defineConfig({
  testDir: './e2e',
  workers: 1,
  retries: 0,
  reporter: [['list'], ['html', { open: 'never' }]],
  outputDir: 'test-results',
  globalTeardown: './e2e/global-teardown.mjs',
  use: {
    baseURL: 'http://localhost:8000',
    browserName: 'chromium',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  webServer: [
    {
      command: 'node frontend/server.mjs',
      url: 'http://127.0.0.1:8000/',
      env: { FRONTEND_PORT: '8000' },
      reuseExistingServer: false,
      timeout: 15_000,
    },
    {
      command: 'node server/index.mjs',
      url: 'http://127.0.0.1:3000/api/admin/registrations',
      env: {
        PORT: '3000',
        FRONTEND_ORIGIN: 'http://localhost:8000',
        REGISTRATION_DB_PATH: join(testDirectory, 'registrations.sqlite'),
        ADMIN_USERNAME: 'e2e-admin',
        ADMIN_PASSWORD: 'e2e-password',
      },
      reuseExistingServer: false,
      timeout: 15_000,
    },
  ],
});
