import { describe, expect, it } from 'vitest';
import type { AccountType } from '../../src/js/api/models/Account';
import type { Operation } from '../../src/js/api/models/Transaction';
import { enrichTransaction } from '../../src/js/selectors/TransactionSelector';

const op = (account_type: AccountType, amount: number, rate?: number): Operation => ({
    account_id: 1,
    amount,
    rate,
    account: {
        id: 1,
        name: account_type.toLowerCase(),
        account_type,
        currency_id: 978,
        balance: 0,
        primary_balance: 0,
        operational: false,
        favorite: false,
    },
});

const enrich = (...operations: Operation[]) =>
    enrichTransaction([{ id: 1, timestamp: '2017-02-04T16:45:36', operations }])[0];

describe('enrichTransaction', () => {
    it.each([
        ['income', [op('INCOME', -150), op('ASSET', 150)], { color: 'lime', total: 150 }],
        ['spending', [op('ASSET', -100), op('EXPENSE', 100)], { color: 'red', total: -100 }],
        ['a transfer', [op('ASSET', -100), op('ASSET', 100)], { color: 'orange', total: 100 }],
        ['a transfer with a rate', [op('ASSET', -100), op('ASSET', 200, 0.5)], { color: 'orange', total: 100 }],
        ['income spent at once', [op('INCOME', -70), op('EXPENSE', 70), op('ASSET', 0)], { color: 'red', total: 70 }],
        [
            'income partly spent',
            [op('INCOME', -150), op('ASSET', 50), op('EXPENSE', 100)],
            { color: 'lime', total: 50 },
        ],
        ['no assets at all', [op('INCOME', -70), op('EXPENSE', 70)], { color: 'black', total: 0 }],
    ])('summarises %s', (_, operations, summary) => {
        expect(enrich(...operations).summary).toEqual(summary);
    });

    it('names the other side of the transaction, and assets only when there is nothing else', () => {
        expect(enrich(op('ASSET', -100), op('EXPENSE', 100)).accountNames).toBe('expense');
        expect(enrich(op('ASSET', -100), op('ASSET', 100)).accountNames).toBe('asset, asset');
    });

    it('colors operations and formats the date', () => {
        const enriched = enrich(op('INCOME', -2), op('ASSET', 1), op('EXPENSE', 1), { account_id: 7, amount: 0 });
        expect(enriched.operations.map(o => o.color)).toEqual(['lime', 'orange', 'red', 'black']);
        expect(enriched.dt).toBe('2017-02-04');
    });
});
