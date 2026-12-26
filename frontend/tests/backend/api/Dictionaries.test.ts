import moment from 'moment';
import { describe, expect, it } from 'vitest';
import { deleteCategory, listCategories, saveCategory } from '../../../src/js/api/Categories';
import { listCurrencies, saveCurrency } from '../../../src/js/api/Currency';
import { listRates } from '../../../src/js/api/Rates';
import { listSettings, saveSetting } from '../../../src/js/api/Settings';
import { listTags } from '../../../src/js/api/Tags';
import type { Currency, Setting } from '../../../src/js/api/model';
import { expectErr, expectOk } from '../../support/results';
import { createCategory, createHousehold } from '../../support/seed';

describe('Categories API', () => {
    it('creates, nests and deletes categories', async () => {
        const home = expectOk(await saveCategory({ name: 'Home', priority: 1, account_type: 'EXPENSE' }));
        expectOk(await saveCategory({ name: 'Repairs', priority: 1, account_type: 'EXPENSE', parent_id: home.id }));

        const listed = expectOk(await listCategories()).find(c => c.id === home.id);
        expect(listed?.children?.map(c => c.name)).toEqual(['Repairs']);

        expect((await deleteCategory(home.id as number)).some).toBe(true);
        expect(expectOk(await listCategories()).map(c => c.name)).not.toContain('Home');
    });

    // The answer has null for the children
    it('updates a category', async () => {
        const category = await createCategory();
        expect(expectOk(await saveCategory({ ...category, name: 'Prizes' })).name).toBe('Prizes');
    });

    it('returns the backend problem for a parent of another account type', async () => {
        const expense = await createCategory();
        const problem = expectErr(
            await saveCategory({ name: 'Wages', priority: 1, account_type: 'INCOME', parent_id: expense.id })
        );
        expect(problem).toMatchObject({ status: 412, code: 'CATEGORY_INVALID_TYPE' });
    });
});

describe('Currency API', () => {
    it('activates a currency', async () => {
        const find = async () => expectOk(await listCurrencies()).find(c => c.code === 'GBP') as Currency;
        const pound = await find();
        expect(pound.active).toBe(false);
        expect(expectOk(await saveCurrency({ ...pound, active: true })).active).toBe(true);
        expect((await find()).active).toBe(true);
    });
});

describe('Rates API', () => {
    it('lists the rates of a moment', async () => {
        const rates = expectOk(await listRates(moment()));
        expect(rates.find(r => r.from === 840 && r.to === 978)?.rate).toBeGreaterThan(0);
    });
});

describe('Settings API', () => {
    it.each<Setting>([
        { id: 'currency.primary', value: '840' },
        { id: 'ui.transaction.closedialog', value: 'false' },
        { id: 'ui.language', value: 'de' },
        { id: 'ui.overviewpanel.widgets', value: '{"lt":"accounts","rt":"asset","lb":"budget","rb":"finance"}' },
    ])('stores $id', async setting => {
        expect(expectOk(await saveSetting(setting))).toEqual(setting);
        expect(expectOk(await listSettings())).toContainEqual(setting);
    });

    it.each<Setting>([
        { id: 'mnt.transaction.reindex', value: 'true' },
        { id: 'mnt.reporting.refresh', value: 'true' },
    ])('starts $id, which is not stored', async setting => {
        expect(expectOk(await saveSetting(setting)).id).toBe(setting.id);
        expect(expectOk(await listSettings()).map(s => s.id)).not.toContain(setting.id);
    });

    it('returns the backend problem for an unknown currency', async () => {
        const problem = expectErr(await saveSetting({ id: 'currency.primary', value: '1' }));
        expect(problem.status).toBeGreaterThanOrEqual(400);
        expect(problem.code).toMatch(/^[A-Z_]+$/);
    });
});

describe('Tags API', () => {
    it('lists the tags transactions have used', async () => {
        const { addTransaction } = await createHousehold();
        await addTransaction('Transaction:Rent:V1', { tags: ['frontend-test'] });
        expect(expectOk(await listTags())).toContain('frontend-test');
    });
});
