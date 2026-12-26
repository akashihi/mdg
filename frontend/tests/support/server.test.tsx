import { http, HttpResponse } from 'msw/http';
import { describe, expect, it, vi } from 'vitest';
import { listCurrencies } from '../../src/js/api/Currency';
import { server } from './server';

describe('fake backend', () => {
    it('answers the relative /api URLs the app uses', async () => {
        const currency = { id: 978, code: 'EUR', name: 'Euro', active: true };
        server.use(http.get('/api/currencies', () => HttpResponse.json({ currencies: [currency] })));

        const result = await listCurrencies();
        expect(result.ok).toBe(true);
        expect(result.val).toEqual([currency]);
    });

    it('rejects a request no test has faked', async () => {
        vi.spyOn(console, 'error').mockImplementation(() => undefined);
        await expect(listCurrencies()).rejects.toThrow();
    });
});
