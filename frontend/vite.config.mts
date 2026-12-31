import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

// The backend knows nothing about the /api prefix
const proxy = { '/api/': { target: 'http://127.0.0.1:8080', rewrite: (path: string) => path.replace(/^\/api/, '') } };

export default defineConfig({
    plugins: [react()],
    build: {
        // The same as in tsconfig.json
        target: 'es2022',
        license: { fileName: 'licenses.md' },
    },
    server: { proxy },
    // Serves the production build the way default.conf does with nginx. Used by the browser tests
    preview: { host: '127.0.0.1', port: 4173, strictPort: true, proxy },
    // Every test project extends this part
    test: {
        alias: {
            // Redux Toolkit has to share the app's copy of immer, as it does in the production bundle.
            // Left alone it would load its CommonJS build, with a second immer that breaks nested produce() calls
            '@reduxjs/toolkit': fileURLToPath(
                new URL('node_modules/@reduxjs/toolkit/dist/redux-toolkit.esm.js', import.meta.url)
            ),
        },
        // Spies are undone before every test, so one test can't leak a mock into the next
        restoreMocks: true,
        // See the alias above
        server: { deps: { inline: ['@reduxjs/toolkit', 'immer'] } },
        // Known noise from selects rendered before their options are loaded, and from libraries
        onConsoleLog: log =>
            !/out-of-range value|Highcharts warning: Consider including|loading @emotion\/react when/.test(log),
        projects: [
            {
                // Plain logic: runs in Node, no DOM, no backend
                extends: true,
                test: {
                    name: 'node',
                    environment: 'node',
                    include: ['tests/**/*.test.ts'],
                    exclude: ['tests/backend/**'],
                },
            },
            {
                // Exceptional cases the real backend can't produce on demand: runs in jsdom, backend faked by MSW
                extends: true,
                test: {
                    name: 'dom',
                    environment: 'jsdom',
                    include: ['tests/**/*.test.tsx'],
                    exclude: ['tests/backend/**'],
                    setupFiles: ['tests/support/setup.jsdom.ts', 'tests/support/setup.dom.ts'],
                },
            },
            {
                // Everything else: runs in jsdom against the real backend on localhost:8080.
                // DELETES ALL DATA in the local mdg database before every test
                extends: true,
                test: {
                    name: 'backend',
                    environment: 'jsdom',
                    include: ['tests/backend/**/*.test.{ts,tsx}'],
                    globalSetup: ['tests/support/globalSetup.backend.ts'],
                    setupFiles: ['tests/support/setup.jsdom.ts', 'tests/support/setup.backend.ts'],
                    // All files share one database
                    fileParallelism: false,
                    // A project with its own worker limit has to run in its own group
                    sequence: { groupOrder: 1 },
                    testTimeout: 30_000,
                    hookTimeout: 20_000,
                },
            },
        ],
    },
});
