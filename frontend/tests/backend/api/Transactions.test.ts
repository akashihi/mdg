import moment from 'moment';
import { beforeEach, describe, expect, it } from 'vitest';
import type { TransactionFilterParams } from '../../../src/js/api/Transactions';
import {
    deleteTransaction,
    listTransactions,
    loadTransactions,
    saveTransaction,
} from '../../../src/js/api/Transactions';
import type { Transaction } from '../../../src/js/api/model';
import { expectErr, expectOk } from '../../support/results';
import type { Household } from '../../support/seed';
import { createHousehold } from '../../support/seed';

let household: Household;

const comments = async (filter: Partial<TransactionFilterParams>) =>
    expectOk(await listTransactions(filter, 10)).transactions.map(t => t.comment);

describe('Transactions API', () => {
    beforeEach(async () => {
        household = await createHousehold();
    });

    const newTransaction = (): Transaction => ({
        id: -1,
        timestamp: '2017-02-06T10:00:00',
        comment: 'February rent',
        tags: ['home'],
        operations: [
            { account_id: household.wallet.id, amount: -100, rate: 1 },
            { account_id: household.rent.id, amount: 100, rate: 1 },
        ],
    });

    it('creates a transaction when it has no real id yet', async () => {
        const saved = expectOk(await saveTransaction(newTransaction()));
        expect(saved.id).toBeGreaterThan(0);
        expect(saved).toMatchObject({ comment: 'February rent', timestamp: '2017-02-06T10:00:00', tags: ['home'] });
        expect(await comments({})).toEqual(['February rent']);
    });

    it('updates a transaction that has an id', async () => {
        const created = expectOk(await saveTransaction(newTransaction()));
        const saved = expectOk(await saveTransaction({ ...created, comment: 'Corrected' }));
        expect(saved.id).toBe(created.id);
        expect(await comments({})).toEqual(['Corrected']);
    });

    it('returns the backend problem when a transaction is not balanced', async () => {
        const unbalanced = newTransaction();
        unbalanced.operations[1].amount = 70;
        expect(expectErr(await saveTransaction(unbalanced))).toMatchObject({
            status: 412,
            code: 'TRANSACTION_NOT_BALANCED',
        });
    });

    it('lists the newest transactions first, with the accounts of their operations', async () => {
        await household.addTransaction('Transaction:Rent:V1', { comment: 'Older' });
        await household.addTransaction('Transaction:Income:V1', { comment: 'Newer' });

        const { transactions } = expectOk(await listTransactions({}, 10));
        expect(transactions.map(t => t.comment)).toEqual(['Newer', 'Older']);
        expect(transactions[1].operations.map(o => o.account?.name).sort()).toEqual(['Rent', 'Salary', 'Wallet']);
    });

    it('filters by period, counting both days in full', async () => {
        await household.addTransaction('Transaction:Rent:V1', { comment: 'Before', timestamp: '2017-02-03T23:59:59' });
        await household.addTransaction('Transaction:Rent:V1', { comment: 'First', timestamp: '2017-02-04T00:00:00' });
        await household.addTransaction('Transaction:Rent:V1', { comment: 'Last', timestamp: '2017-02-05T23:59:59' });
        await household.addTransaction('Transaction:Rent:V1', { comment: 'After', timestamp: '2017-02-06T00:00:00' });

        const filter = { notEarlier: moment('2017-02-04T15:00:00'), notLater: moment('2017-02-05T09:00:00') };
        expect(await comments(filter)).toEqual(['Last', 'First']);
    });

    it('filters by comment, account and tag', async () => {
        await household.addTransaction('Transaction:Rent:V1', { comment: 'Flat', tags: ['home', 'monthly'] });
        await household.addTransaction('Transaction:Income:V1', { comment: 'Paycheck', tags: ['work'] });

        expect(await comments({ comment: 'paycheck' })).toEqual(['Paycheck']);
        expect(await comments({ account_id: [household.rent.id] })).toEqual(['Flat']);
        expect(await comments({ account_id: [household.rent.id, household.salary.id] })).toHaveLength(2);
        expect(await comments({ tag: ['work'] })).toEqual(['Paycheck']);
    });

    it('pages through the list with a cursor', async () => {
        for (let day = 1; day <= 5; day++) {
            const timestamp = `2017-02-0${day}T12:00:00`;
            await household.addTransaction('Transaction:Rent:V1', { comment: `Day ${day}`, timestamp });
        }
        const first = expectOk(await listTransactions({}, 2));
        expect(first.transactions.map(t => t.comment)).toEqual(['Day 5', 'Day 4']);
        expect(first.left).toBe(3);

        const second = expectOk(await loadTransactions(first.next));
        expect(second.transactions.map(t => t.comment)).toEqual(['Day 3', 'Day 2']);
        expect(second.left).toBe(1);

        const last = expectOk(await loadTransactions(second.next));
        expect(last.transactions.map(t => t.comment)).toEqual(['Day 1']);
        expect(last).toMatchObject({ next: '', left: 0 });
    });

    it('deletes a transaction', async () => {
        const { id } = await household.addTransaction('Transaction:Rent:V1');
        expect((await deleteTransaction(id)).some).toBe(true);
        expect(await comments({})).toEqual([]);
        expect((await deleteTransaction(id)).some).toBe(false);
    });

    // Both are optional in the API, which answers null for them
    it('lists transactions created without a comment and rates', async () => {
        const { wallet, rent } = household;
        const operations = [
            { account_id: wallet.id, amount: -10 },
            { account_id: rent.id, amount: 10 },
        ];
        await household.addTransaction('Transaction:Rent:V1', { comment: undefined, operations });
        expect(await comments({})).toHaveLength(1);
    });
});
