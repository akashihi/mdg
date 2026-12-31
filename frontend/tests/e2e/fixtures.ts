import { test as base, expect } from '@playwright/test';
import { applyPreferences, connectDatabase, resetDatabase, TEST_PREFERENCES } from '../support/backend';

interface Fixtures {
    cleanDatabase: void;
    noErrors: void;
}

export const test = base.extend<Fixtures>({
    cleanDatabase: [
        // eslint-disable-next-line no-empty-pattern
        async ({}, use) => {
            const database = await connectDatabase();
            await resetDatabase(database);
            await database.end();
            await applyPreferences(TEST_PREFERENCES);
            await use();
        },
        { auto: true },
    ],
    // Any exception, console error or failed request on the page fails the test
    noErrors: [
        async ({ page, baseURL }, use) => {
            const errors: string[] = [];
            page.on('pageerror', e => errors.push(String(e)));
            page.on('console', message => message.type() === 'error' && errors.push(message.text()));
            // The icon font comes from Google. The tests shouldn't depend on it
            await page.route(
                url => url.origin !== baseURL,
                route => route.fulfill({ contentType: 'text/css', body: '' })
            );
            await use();
            expect(errors).toEqual([]);
        },
        { auto: true },
    ],
});

export { expect };
