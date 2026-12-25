import { describe, expect, it } from 'vitest';
import { accountsTree, deleteAccount, getAccountStatus, listAccounts, saveAccount } from '../../../src/js/api/Accounts';
import { Account } from '../../../src/js/api/model';
import { api } from '../../support/backend';
import { expectErr, expectOk } from '../../support/results';
import { createAccount, createCategory, createHousehold } from '../../support/seed';

const newAccount: Account = {
    id: -1,
    account_type: 'ASSET',
    currency_id: 978,
    name: 'Piggy bank',
    balance: 0,
    primary_balance: 0,
    operational: false,
    favorite: true,
};

const names = async () => expectOk(await listAccounts()).map(a => a.name);

describe('Accounts API', () => {
    it('lists accounts with their currency and balance', async () => {
        const { wallet, addTransaction } = await createHousehold();
        await addTransaction('Transaction:Rent:V1');

        const listed = expectOk(await listAccounts()).find(a => a.id === wallet.id);
        expect(listed).toMatchObject({
            name: 'Wallet',
            account_type: 'ASSET',
            balance: 50,
            primary_balance: 50,
            currency: { id: 978, code: 'EUR' },
        });
    });

    it('converts balances to the primary currency', async () => {
        const { usdWallet, addTransaction } = await createHousehold();
        await addTransaction('Transaction:MultiCurrency:V1');

        const listed = expectOk(await listAccounts()).find(a => a.id === usdWallet.id) as Account;
        expect(listed.balance).toBe(200);
        // Depends on the current rate, so only check that a conversion took place
        expect(listed.primary_balance).toBeGreaterThan(0);
        expect(listed.primary_balance).not.toBe(200);
    });

    it('creates an account when it has no real id yet', async () => {
        const saved = expectOk(await saveAccount(newAccount));
        expect(saved).toMatchObject({ name: 'Piggy bank', favorite: true, operational: false });
        expect(saved.id).toBeGreaterThan(0);
        expect(await names()).toContain('Piggy bank');
    });

    it('updates an account that has an id', async () => {
        const rent = await createAccount('Account:Expense:V1');
        const saved = expectOk(await saveAccount({ ...rent, name: 'Mortgage', hidden: true }));
        expect(saved).toMatchObject({ id: rent.id, name: 'Mortgage', hidden: true });
        expect(await names()).toContain('Mortgage');
        expect(await names()).not.toContain('Rent');
    });

    // The answer embeds the category, with null for its children
    it('updates an account that has a category', async () => {
        const wallet = await createAccount('Account:Asset:V1');
        expect(expectOk(await saveAccount({ ...wallet, name: 'Purse' })).name).toBe('Purse');
    });

    it('returns the backend problem when an account is rejected', async () => {
        const wallet = await createAccount('Account:Asset:V1');
        const problem = expectErr(await saveAccount({ ...wallet, currency_id: 840 }));
        expect(problem).toMatchObject({ status: 422, code: 'ACCOUNT_CURRENCY_ASSET' });
    });

    it('groups accounts into a tree of categories', async () => {
        const category = await createCategory({ name: 'Home' });
        await createAccount('Account:Expense:V1', { category_id: category.id });

        const tree = expectOk(await accountsTree());
        const home = tree.expense.categories.find(c => c.name === 'Home');
        expect(home?.accounts.map(a => a.name)).toEqual(['Rent']);
        expect(tree.income.accounts).toEqual([]);
    });

    it('calls an account deletable only while it has no transactions', async () => {
        const { wallet, addTransaction } = await createHousehold();
        expect(expectOk(await getAccountStatus(wallet))).toEqual({ id: wallet.id, deletable: true });

        await addTransaction('Transaction:Rent:V1');
        expect(expectOk(await getAccountStatus(wallet)).deletable).toBe(false);
    });

    // The delete functions answer Some on success and None on failure, and their callers rely on it
    it('deletes an account', async () => {
        const wallet = await createAccount('Account:Asset:V1');
        expect((await deleteAccount(wallet.id)).some).toBe(true);
        expect(await names()).not.toContain('Wallet');
    });

    it('does not report success when an account in use is not deleted', async () => {
        const { wallet, addTransaction } = await createHousehold();
        await addTransaction('Transaction:Rent:V1');
        expect((await deleteAccount(wallet.id)).some).toBe(false);
        expect(await names()).toContain('Wallet');
    });

    // BUG: the flags are optional in the API, which answers null for them, and the whole list is then rejected
    it.fails('lists accounts created without the favorite and operational flags', async () => {
        await api('POST', '/accounts', { account_type: 'EXPENSE', currency_id: 978, name: 'Food' });
        expect(await names()).toContain('Food');
    });
});
