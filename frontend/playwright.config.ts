import { defineConfig, devices } from '@playwright/test';

const URL = 'http://127.0.0.1:4173';

// Smoke tests of the production build in a real browser, against the real backend on localhost:8080.
// They DELETE ALL DATA in the local mdg database before every test
export default defineConfig({
    testDir: 'tests/e2e',
    globalSetup: './tests/support/globalSetup.backend.ts',
    // All tests share one database
    workers: 1,
    forbidOnly: !!process.env.CI,
    reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
    use: {
        ...devices['Desktop Chrome'],
        baseURL: URL,
        trace: 'retain-on-failure',
    },
    webServer: {
        // Always a fresh build, so the tests can't pass on an outdated one
        command: 'npm run build && node node_modules/vite/bin/vite.js preview --config vite.preview.config.mts',
        url: URL,
        timeout: 180_000,
        reuseExistingServer: false,
    },
});
