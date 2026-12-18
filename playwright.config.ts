import { defineConfig, devices } from '@playwright/test';

// Set CHROME_PATH to use an installed Chrome instead of Playwright's download.
const executablePath = process.env.CHROME_PATH || undefined;

export default defineConfig({
  testDir: 'e2e',
  timeout: 30_000,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL: 'http://localhost:4321',
    ...devices['Pixel 7'],
    launchOptions: {
      ...(executablePath ? { executablePath } : {}),
      // Never request real ads from tests: that would be invalid traffic on the AdSense account.
      args: [
        '--host-resolver-rules=MAP *.googlesyndication.com ~NOTFOUND, MAP *.doubleclick.net ~NOTFOUND, MAP *.adtrafficquality.google ~NOTFOUND, MAP *.googleadservices.com ~NOTFOUND',
      ],
    },
  },
  webServer: {
    command: 'node scripts/serve-dist.mjs',
    url: 'http://localhost:4321',
    reuseExistingServer: !process.env.CI,
  },
});
