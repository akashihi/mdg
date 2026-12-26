import Ajv from 'ajv/dist/jtd';
import { describe, expect, it } from 'vitest';
import {
    parseError,
    parseListResponse,
    parsePageableResponse,
    parseResponse,
    updateRequestParameters,
} from '../../src/js/api/base';
import type { Pageable } from '../../src/js/api/models/Pageable';
import { expectErr, expectOk } from '../support/results';

interface Item {
    id: number;
}

const ajv = new Ajv();
const item = { properties: { id: { type: 'uint32' } } } as const;
const page = {
    properties: {
        self: { type: 'string' },
        first: { type: 'string' },
        next: { type: 'string' },
        left: { type: 'uint32' },
    },
} as const;
const parseItem = ajv.compileParser<Item>(item);
const parseItems = ajv.compileParser<Record<string, Item[]>>({ properties: { items: { elements: item } } });
const parsePage = ajv.compileParser<Pageable>(page);

const problem = { status: 412, code: 'BUDGET_OVERLAPPING', title: 'Budgets overlap' };

const parsers = [
    { name: 'parseResponse', parse: (r: Response) => parseResponse(r, parseItem) },
    { name: 'parseListResponse', parse: (r: Response) => parseListResponse(r, parseItems, 'items') },
    { name: 'parsePageableResponse', parse: (r: Response) => parsePageableResponse(r, parsePage) },
];

describe.each(parsers)('$name', ({ parse }) => {
    it('passes a problem from the backend on', async () => {
        const response = new Response(JSON.stringify(problem), { status: 412 });
        expect(expectErr<unknown, unknown>(await parse(response))).toEqual(problem);
    });

    it.each([
        ['an HTML error page', '<html>Bad gateway</html>'],
        ['an empty body', ''],
        ['JSON that is not a problem', '{"error":"oops"}'],
    ])('makes a problem out of %s', async (_, body) => {
        expect(expectErr<unknown, unknown>(await parse(new Response(body, { status: 502 })))).toMatchObject({
            status: 502,
            code: 'BACKEND_ERROR',
        });
    });

    it.each([
        ['malformed JSON', '{"id":'],
        ['an unexpected structure', '{"id":"one"}'],
        ['an empty body', ''],
    ])('rejects %s', async (_, body) => {
        expect(expectErr<unknown, unknown>(await parse(new Response(body)))).toMatchObject({
            status: 615,
            code: 'API_INVALID_OBJECT',
        });
    });
});

describe('successful responses', () => {
    it('are unwrapped', async () => {
        expect(expectOk(await parseResponse(new Response('{"id":1}'), parseItem))).toEqual({ id: 1 });
        expect(expectOk(await parseListResponse(new Response('{"items":[{"id":1}]}'), parseItems, 'items'))).toEqual([
            { id: 1 },
        ]);
        const body = { self: 'a', first: 'b', next: '', left: 0 };
        expect(expectOk(await parsePageableResponse(new Response(JSON.stringify(body)), parsePage))).toEqual(body);
    });
});

describe('parseError', () => {
    it('keeps the optional fields', () => {
        const full = { ...problem, instance: '/budgets', detail: 'Choose other dates' };
        expect(parseError(new Response(null, { status: 412 }), JSON.stringify(full))).toEqual(full);
    });
});

describe('updateRequestParameters', () => {
    it('sends data as versioned JSON, and no body without data', () => {
        const headers = { 'Content-Type': 'application/vnd.mdg+json;version=1' };
        expect(updateRequestParameters('PUT', { id: 1 })).toEqual({ method: 'PUT', headers, body: '{"id":1}' });
        expect(updateRequestParameters('DELETE')).toEqual({ method: 'DELETE', headers });
    });
});
