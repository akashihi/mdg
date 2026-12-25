import { defineConfig } from 'vitest/config';

export default defineConfig({
    test: {
        // Spies are undone before every test, so one test can't leak a mock into the next
        restoreMocks: true,
        projects: [
            {
                // Plain logic: runs in Node, no DOM
                test: { name: 'node', environment: 'node', include: ['tests/**/*.test.ts'] },
            },
            {
                // Components: runs in jsdom, with the backend faked by MSW
                test: {
                    name: 'dom',
                    environment: 'jsdom',
                    include: ['tests/**/*.test.tsx'],
                    setupFiles: ['tests/support/setup.dom.ts'],
                },
            },
        ],
    },
});
