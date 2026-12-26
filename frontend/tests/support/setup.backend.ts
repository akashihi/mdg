import { cleanup } from '@testing-library/react';
import { http } from 'msw/http';
import { passthrough } from 'msw/utils/passthrough';
import type { Client } from 'pg';
import { afterAll, afterEach, beforeAll, beforeEach } from 'vitest';
import { applyPreferences, BACKEND_URL, connectDatabase, resetDatabase, TEST_PREFERENCES } from './backend';
import { proxyToBackend, waitForPendingRequests } from './proxy';
import { server } from './server';

let database: Client;

const useRealBackend = () =>
    server.resetHandlers(
        http.all(`${BACKEND_URL}/*`, () => passthrough()),
        proxyToBackend
    );

beforeAll(async () => {
    server.listen({ onUnhandledFrame: 'error' });
    database = await connectDatabase();
});

beforeEach(async () => {
    useRealBackend();
    await resetDatabase(database);
    await applyPreferences(TEST_PREFERENCES);
});

afterEach(async () => {
    cleanup();
    await waitForPendingRequests();
});

afterAll(async () => {
    await database.end();
    server.close();
});
