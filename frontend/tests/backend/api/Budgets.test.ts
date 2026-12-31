import { describe, expect, it } from 'vitest';
import {
    copyBudget,
    deleteBudget,
    listBudgets,
    loadBudget,
    loadBudgetEntries,
    loadBudgets,
    loadCurrentBudget,
    saveBudget,
    saveBudgetEntry,
} from '../../../src/js/api/Budgets';
import type { BudgetEntry } from '../../../src/js/api/model';
import { expectErr, expectOk } from '../../support/results';
import { createAccount, createBudget, createCategory, createHousehold } from '../../support/seed';

const FEBRUARY = 20170204;
const MARCH = 20170301;
const FROM_RESET_SQL = 20310101;

async function rentEntry(budget: number): Promise<BudgetEntry> {
    const { expense } = expectOk(await loadBudgetEntries(budget, 'all'));
    const entries = expense.entries.concat(expense.categories.flatMap(c => c.entries));
    return entries.find(e => e.account?.name === 'Rent') as BudgetEntry;
}

describe('Budgets API', () => {
    it('creates a budget, whose id comes from its first day', async () => {
        const saved = expectOk(await saveBudget({ id: -1, term_beginning: '2017-02-04', term_end: '2017-02-26' }));
        expect(saved).toMatchObject({ id: FEBRUARY, term_beginning: '2017-02-04', term_end: '2017-02-26' });
    });

    it('updates the term of a budget', async () => {
        await createBudget('Budget:Feb:V1');
        const saved = await saveBudget({ id: FEBRUARY, term_beginning: '2017-02-04', term_end: '2017-02-20' });
        expect(expectOk(saved).term_end).toBe('2017-02-20');
    });

    it('returns the backend problem for overlapping budgets', async () => {
        await createBudget('Budget:Feb:V1');
        const problem = expectErr(await saveBudget({ id: -1, term_beginning: '2017-02-20', term_end: '2017-03-20' }));
        expect(problem).toMatchObject({ status: 412, code: 'BUDGET_OVERLAPPING' });
    });

    it('pages through budgets, newest first', async () => {
        await createBudget('Budget:Feb:V1');
        await createBudget('Budget:Mar:V1');

        const first = expectOk(await listBudgets(2));
        expect(first.budgets.map(b => b.id)).toEqual([FROM_RESET_SQL, MARCH]);
        expect(first.left).toBe(1);

        const last = expectOk(await loadBudgets(first.next));
        expect(last.budgets.map(b => b.id)).toEqual([FEBRUARY]);
        expect(last).toMatchObject({ next: '', left: 0 });
    });

    it('loads a budget with its totals', async () => {
        const { addTransaction } = await createHousehold();
        await createBudget('Budget:Feb:V1');
        await addTransaction('Transaction:Rent:V1');

        const budget = expectOk(await loadBudget(FEBRUARY));
        expect(budget.incoming_amount).toBe(0);
        expect(budget.outgoing_amount.actual).toBe(50);
        expect(budget.state.income.actual).toBe(150);
        expect(budget.state.expense.actual).toBe(100);
    });

    it('answers "not found" when no budget covers today', async () => {
        expect(expectErr(await loadCurrentBudget())).toMatchObject({ status: 404, code: 'BUDGET_NOT_FOUND' });
    });

    it('changes the planned amount of an entry', async () => {
        await createHousehold();
        await createBudget('Budget:Feb:V1');

        const entry = await rentEntry(FEBRUARY);
        expect(entry.expected_amount).toBe(0);
        const saved = expectOk(await saveBudgetEntry({ ...entry, expected_amount: 900 }, FEBRUARY));
        expect(saved).toMatchObject({ id: entry.id, expected_amount: 900 });
        expect((await rentEntry(FEBRUARY)).expected_amount).toBe(900);
    });

    it('groups entries by the category of their account', async () => {
        const category = await createCategory({ name: 'Home' });
        await createAccount('Account:Expense:V1', { category_id: category.id });
        await createBudget('Budget:Feb:V1');

        const { expense } = expectOk(await loadBudgetEntries(FEBRUARY, 'all'));
        const home = expense.categories.find(c => c.name === 'Home');
        expect(home?.entries.map(e => e.account?.name)).toEqual(['Rent']);
    });

    it('leaves empty entries out of the nonzero filter', async () => {
        await createHousehold();
        await createBudget('Budget:Feb:V1');
        const { expense } = expectOk(await loadBudgetEntries(FEBRUARY, 'nonzero'));
        expect(expense.entries).toEqual([]);
    });

    it.each([
        { overwrite: false, expected: 300 },
        { overwrite: true, expected: 900 },
    ])('copies planned amounts to another budget, overwrite: $overwrite', async ({ overwrite, expected }) => {
        await createHousehold();
        await createBudget('Budget:Feb:V1');
        await createBudget('Budget:Mar:V1');
        await saveBudgetEntry({ ...(await rentEntry(FEBRUARY)), expected_amount: 900 }, FEBRUARY);
        await saveBudgetEntry({ ...(await rentEntry(MARCH)), expected_amount: 300 }, MARCH);

        expect((await copyBudget(FEBRUARY, MARCH, overwrite)).some).toBe(true);
        expect((await rentEntry(MARCH)).expected_amount).toBe(expected);
    });

    it('deletes a budget', async () => {
        await createBudget('Budget:Feb:V1');
        expect((await deleteBudget(FEBRUARY)).some).toBe(true);
        expect(expectErr(await loadBudget(FEBRUARY)).code).toBe('BUDGET_NOT_FOUND');
        expect((await deleteBudget(FEBRUARY)).some).toBe(false);
    });
});
