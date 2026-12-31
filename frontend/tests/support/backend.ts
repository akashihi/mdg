import { readFileSync } from 'fs';
import { join } from 'path';
import { Client } from 'pg';

// Deliberately not configurable: the tests delete everything, so they only ever talk to localhost
export const BACKEND_URL = 'http://localhost:8080';
const DATABASE_URL = 'postgres://mdg:mdg@localhost:5432/mdg';

const RESET_SQL = join(__dirname, '..', '..', '..', 'docs', 'openapi', 'reset.sql');

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Json = any;

/** Talks to the backend directly, not through the code under test. Fails on any error response. */
export async function api(method: string, path: string, body?: unknown): Promise<Json> {
    const response = await fetch(BACKEND_URL + path, {
        method,
        headers: { 'Content-Type': 'application/vnd.mdg+json;version=1' },
        body: body === undefined ? undefined : JSON.stringify(body),
    });
    const text = await response.text();
    if (!response.ok) {
        throw new Error(`${method} ${path} answered ${response.status}: ${text}`);
    }
    return text ? JSON.parse(text) : undefined;
}

export async function connectDatabase(): Promise<Client> {
    const client = new Client({ connectionString: DATABASE_URL });
    await client.connect();
    return client;
}

/** Same reset the schemathesis run uses. It leaves one expense account and the January 2031 budget behind. */
export async function resetDatabase(client: Client): Promise<void> {
    await client.query(readFileSync(RESET_SQL, 'utf8'));
}

// reset.sql leaves settings and currencies alone, so these are put back through the API

export interface Preferences {
    settings: Record<string, string>;
    activeCurrencies: number[];
}

export const TEST_PREFERENCES: Preferences = {
    settings: {
        'currency.primary': '978',
        'ui.transaction.closedialog': 'true',
        'ui.language': 'en-US',
        'ui.overviewpanel.widgets': '{"lt":"finance","rt":"asset","lb":"budget","rb":"transactions"}',
    },
    activeCurrencies: [203, 643, 840, 978],
};

export async function readPreferences(): Promise<Preferences> {
    const { settings } = await api('GET', '/settings');
    const { currencies } = await api('GET', '/currencies');
    return {
        settings: Object.fromEntries(settings.map((s: Json) => [s.id, s.value])),
        activeCurrencies: currencies.filter((c: Json) => c.active).map((c: Json) => c.id),
    };
}

/** Writes only what differs, so it costs two reads when nothing has changed. */
export async function applyPreferences(wanted: Preferences): Promise<void> {
    const { settings } = await api('GET', '/settings');
    for (const { id, value } of settings) {
        if (id in wanted.settings && wanted.settings[id] !== value) {
            await api('PUT', `/settings/${id}`, { id, value: wanted.settings[id] });
        }
    }
    const { currencies } = await api('GET', '/currencies');
    for (const currency of currencies) {
        const active = wanted.activeCurrencies.includes(currency.id);
        if (currency.active !== active) {
            await api('PUT', `/currencies/${currency.id}`, { ...currency, active });
        }
    }
}
