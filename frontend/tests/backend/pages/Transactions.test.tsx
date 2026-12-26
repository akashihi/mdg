import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import moment from 'moment';
import { http, HttpResponse } from 'msw/http';
import { beforeEach, describe, expect, it } from 'vitest';
import type { Transaction } from '../../../src/js/api/model';
import { AccountsStore } from '../../../src/js/reducers/AccountReducer';
import { TagStore } from '../../../src/js/reducers/TagReducer';
import { TransactionEdit } from '../../../src/js/reducers/TransactionReducer';
import { choose, renderApp, selects } from '../../support/app';
import { api } from '../../support/backend';
import { waitForPendingRequests } from '../../support/proxy';
import type { Household } from '../../support/seed';
import { createHousehold } from '../../support/seed';
import { server } from '../../support/server';

const daysAgo = (days: number) => moment().subtract(days, 'days').format('YYYY-MM-DDTHH:mm:ss');
const button = (name: string | RegExp, container?: HTMLElement) =>
    (container ? within(container) : screen).getByRole('button', { name });
const row = (comment: string) => screen.getByRole('cell', { name: comment }).closest('tr') as HTMLElement;

describe('Transactions page', () => {
    let household: Household;

    beforeEach(async () => {
        household = await createHousehold();
        const { addTransaction } = household;
        await addTransaction('Transaction:Rent:V1', { comment: 'Flat', timestamp: daysAgo(3), tags: ['home'] });
        await addTransaction('Transaction:Income:V1', { comment: 'Paycheck', timestamp: daysAgo(2), tags: [] });
        await addTransaction('Transaction:Income:V1', { comment: 'Long ago', timestamp: daysAgo(100), tags: [] });
    });

    it('lists the last month', async () => {
        renderApp('/transactions');
        expect(await screen.findByRole('cell', { name: 'Paycheck' })).toBeInTheDocument();

        const cells = within(row('Flat')).getAllByRole('cell');
        expect(cells.map(c => c.textContent)).toEqual([
            '',
            moment(daysAgo(3)).format('YYYY-MM-DD'),
            'Flat',
            '50',
            expect.stringMatching(/^(Salary, Rent|Rent, Salary)$/),
            'home',
            '',
        ]);
        expect(screen.queryByText('Long ago')).not.toBeInTheDocument();
    });

    it('shows the operations of a transaction', async () => {
        renderApp('/transactions');
        await screen.findByRole('cell', { name: 'Flat' });
        await userEvent.click(button('Show operations', row('Flat')));
        expect(await screen.findByRole('cell', { name: 'Wallet' })).toBeInTheDocument();
        expect(screen.getByRole('cell', { name: '-150' })).toBeInTheDocument();
    });

    it('sums up selected transactions', async () => {
        renderApp('/transactions');
        await screen.findByRole('cell', { name: 'Flat' });
        await userEvent.click(within(row('Flat')).getByRole('checkbox'));
        await userEvent.click(within(row('Paycheck')).getByRole('checkbox'));
        expect(screen.getByText('Selected 2 transaction(s) with total change of 200')).toBeInTheDocument();
        await userEvent.click(within(row('Paycheck')).getByRole('checkbox'));
        expect(screen.getByText('Selected 1 transaction(s) with total change of 50')).toBeInTheDocument();
    });

    it('filters by comment and period', async () => {
        renderApp('/transactions');
        await screen.findByRole('cell', { name: 'Flat' });
        await userEvent.click(screen.getAllByRole('button', { name: 'Show operations' })[0]);

        await userEvent.type(await screen.findByRole('textbox', { name: 'Comment contains...' }), 'paycheck');
        await userEvent.click(button('Done'));
        await waitFor(() => expect(screen.queryByRole('cell', { name: 'Flat' })).not.toBeInTheDocument());
        expect(screen.getByRole('cell', { name: 'Paycheck' })).toBeInTheDocument();

        await userEvent.click(button('Year'));
        await userEvent.click(button('Clear'));
        expect(await screen.findByRole('cell', { name: 'Long ago' })).toBeInTheDocument();
        expect(screen.getByRole('cell', { name: 'Flat' })).toBeInTheDocument();
    });

    it('loads further pages', async () => {
        for (let i = 1; i <= 10; i++) {
            await household.addTransaction('Transaction:Income:V1', { comment: `Bonus ${i}`, timestamp: daysAgo(1) });
        }
        renderApp('/transactions');
        await userEvent.click(await screen.findByText('Load next 2 from remaining 2'));
        expect(await screen.findByRole('cell', { name: 'Flat' })).toBeInTheDocument();
        expect(screen.getByRole('cell', { name: 'Bonus 1' })).toBeInTheDocument();
        expect(screen.queryByText(/^Load next/)).not.toBeInTheDocument();
    });

    it('deletes a transaction after confirmation', async () => {
        renderApp('/transactions');
        await screen.findByRole('cell', { name: 'Flat' });
        await userEvent.click(button('Delete', row('Flat')));
        await userEvent.click(button('Delete', await screen.findByRole('dialog')));

        await waitFor(() => expect(screen.queryByRole('cell', { name: 'Flat' })).not.toBeInTheDocument());
        const { transactions } = await api('GET', '/transactions');
        expect(transactions.map((t: Transaction) => t.comment)).toEqual(['Paycheck', 'Long ago']);
    });

    it('edits a transaction', async () => {
        renderApp('/transactions');
        await screen.findByRole('cell', { name: 'Paycheck' });
        await userEvent.click(button('Edit', row('Paycheck')));

        const dialog = await screen.findByRole('dialog');
        const comment = within(dialog).getByRole('textbox', { name: 'Comment on transaction' });
        expect(comment).toHaveValue('Paycheck');
        await userEvent.clear(comment);
        await userEvent.type(comment, 'Wages');
        await userEvent.click(button('Save', dialog));

        expect(await screen.findByText('Wages', { selector: 'td' })).toBeInTheDocument();
        expect(screen.queryByText('Paycheck', { selector: 'td' })).not.toBeInTheDocument();
    });

    it('changes the time of a transaction', async () => {
        const day = moment().subtract(1, 'day').format('YYYY-MM-DD');
        const { id } = await household.addTransaction('Transaction:Rent:V1', {
            comment: 'Dinner',
            timestamp: `${day}T10:20:00`,
        });
        renderApp('/transactions');
        await screen.findByRole('cell', { name: 'Dinner' });
        // The picker drops a half-typed value when the dialog is rendered again, as it is while data is loading
        await waitForPendingRequests();
        await userEvent.click(button('Edit', row('Dinner')));
        const dialog = await screen.findByRole('dialog');
        const minutes = dialog.querySelector<HTMLInputElement>('input[name="minute"]');
        expect(minutes).toHaveValue(20);
        await userEvent.clear(minutes!);
        await userEvent.type(minutes!, '45');
        await userEvent.click(button('Save', dialog));
        await waitFor(async () =>
            expect(await api('GET', `/transactions/${id}`)).toMatchObject({ timestamp: `${day}T10:45:00` })
        );
    });

    it('keeps earlier changes when both the date and the time are changed', async () => {
        const yesterday = moment().subtract(1, 'day');
        const { id } = await household.addTransaction('Transaction:Rent:V1', {
            comment: 'Dinner',
            timestamp: yesterday.format('YYYY-MM-DD[T10:20:00]'),
        });
        renderApp('/transactions');
        await screen.findByRole('cell', { name: 'Dinner' });
        await waitForPendingRequests();
        await userEvent.click(button('Edit', row('Dinner')));
        const dialog = await screen.findByRole('dialog');
        const retype = async (name: string, value: string) => {
            const input = dialog.querySelector<HTMLInputElement>(`input[name="${name}"]`);
            await userEvent.clear(input!);
            await userEvent.type(input!, value);
        };
        const day = yesterday.date() === 1 ? 2 : 1;
        await retype('minute', '45');
        await retype('day', String(day));
        await retype('hour12', '11');
        await userEvent.click(button('Save', dialog));
        const expected = yesterday.clone().date(day).format('YYYY-MM-DD[T11:45:00]');
        await waitFor(async () =>
            expect(await api('GET', `/transactions/${id}`)).toMatchObject({ timestamp: expected })
        );
    });

    it('shows nothing below the table when there are no further pages', async () => {
        renderApp('/transactions');
        await screen.findByRole('cell', { name: 'Flat' });
        expect(screen.queryByText('0', { selector: '.MuiGrid-item' })).not.toBeInTheDocument();
    });
});

describe('A transaction without a comment', () => {
    it('is listed and can get one', async () => {
        const { addTransaction } = await createHousehold();
        const { id } = await addTransaction('Transaction:Rent:V1', { comment: undefined, timestamp: daysAgo(1) });
        renderApp('/transactions');
        await userEvent.click(await screen.findByRole('button', { name: 'Edit' }));
        const dialog = await screen.findByRole('dialog');
        const comment = within(dialog).getByRole('textbox', { name: 'Comment on transaction' });
        expect(comment).toHaveValue('');
        await userEvent.type(comment, 'Flat');
        await userEvent.click(button('Save', dialog));
        await waitFor(async () => expect((await api('GET', `/transactions/${id}`)).comment).toBe('Flat'));
    });
});

describe('Transaction dialog', () => {
    beforeEach(createHousehold);

    async function openDialog() {
        const store = renderApp('/settings');
        // The dialog needs the accounts, which are loaded in the background
        await waitFor(() => expect(store.getState().account.expenseTree.accounts).not.toHaveLength(0));
        await waitFor(() => expect(store.getState().setting.primaryCurrency).toBe(978));
        await userEvent.click(button('Add transaction'));
        return { store, dialog: await screen.findByRole('dialog') };
    }

    async function retype(input: HTMLElement, value: string) {
        await userEvent.clear(input);
        await userEvent.type(input, value);
    }

    const stored = async () => (await api('GET', '/transactions?embed=account')).transactions;
    const operations = (tx: Transaction) =>
        Object.fromEntries(tx.operations.map(o => [o.account?.name, [o.amount, o.rate]]));

    it('saves a simple transaction, calculating the amount', async () => {
        const { dialog } = await openDialog();
        expect(button('Save', dialog)).toBeDisabled();
        expect(within(dialog).getByText('Empty transaction')).toBeInTheDocument();

        await choose(selects(dialog)[0], 'Wallet (€)');
        await choose(selects(dialog)[1], 'Rent (€)');
        await retype(within(dialog).getByLabelText(/^Amount/), '0.1+0.2=');
        expect(within(dialog).getByLabelText('Amount')).toHaveValue('0.3');
        await userEvent.type(within(dialog).getByRole('textbox', { name: 'Comment on transaction' }), 'Small rent');
        await userEvent.click(button('Save', dialog));

        await waitFor(async () => expect(await stored()).toHaveLength(1));
        const [tx] = await stored();
        expect(tx.comment).toBe('Small rent');
        expect(operations(tx)).toEqual({ Wallet: [-0.3, 1], Rent: [0.3, 1] });
    });

    it('offers only accounts of the same currency as a simple destination', async () => {
        const { dialog } = await openDialog();
        await choose(selects(dialog)[0], 'Wallet (€)');
        await userEvent.click(selects(dialog)[1]);
        const options = within(await screen.findByRole('listbox'))
            .getAllByRole('option')
            .map(o => o.textContent);
        expect(options).toContain('Rent (€)');
        expect(options).not.toContain('Wallet USD ($)');
    });

    it('saves several operations in different currencies', async () => {
        const { dialog } = await openDialog();
        await userEvent.click(within(dialog).getByRole('tab', { name: 'Multiple operations' }));
        await choose(selects(dialog)[0], 'Wallet (€)');
        await choose(selects(dialog)[1], 'Wallet USD ($)');

        const rates = within(dialog).getAllByLabelText('Rate');
        expect(rates[0]).toBeDisabled(); // The primary currency
        await retype(within(dialog).getAllByLabelText(/^Amount/)[0], '-100');
        await retype(within(dialog).getAllByLabelText(/^Amount/)[1], '200');
        expect(within(dialog).getByText('Transaction not balanced, disbalance is: 100.00')).toBeInTheDocument();
        await retype(rates[1], '0.5');
        await waitFor(() => expect(button('Save', dialog)).toBeEnabled());
        await userEvent.click(button('Save', dialog));

        await waitFor(async () => expect(await stored()).toHaveLength(1));
        expect(operations((await stored())[0])).toEqual({ Wallet: [-100, 1], 'Wallet USD': [200, 0.5] });
    });

    it('stays open for the next transaction when asked to', async () => {
        const { dialog } = await openDialog();
        await choose(selects(dialog)[0], 'Wallet (€)');
        await choose(selects(dialog)[1], 'Rent (€)');
        await retype(within(dialog).getByLabelText(/^Amount/), '15');
        await userEvent.click(within(dialog).getByRole('checkbox', { name: 'Close dialog on save' }));
        await userEvent.click(button('Save', dialog));

        await waitFor(() => expect(within(dialog).getByLabelText('Amount')).toHaveValue('0'));
        await waitFor(() => expect(button('Save', dialog)).toBeDisabled());
        expect(await stored()).toHaveLength(1);
    });

    async function saveSimple(dialog: HTMLElement) {
        await choose(selects(dialog)[0], 'Wallet (€)');
        await choose(selects(dialog)[1], 'Rent (€)');
        await retype(within(dialog).getByLabelText(/^Amount/), '15');
        await userEvent.click(button('Save', dialog));
    }

    it('closes after saving', async () => {
        const { dialog } = await openDialog();
        await saveSimple(dialog);
        await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
        expect(await stored()).toHaveLength(1);
        await waitForPendingRequests();
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    it.each([
        ['is rejected', () => new HttpResponse(null, { status: 500 }), 'BACKEND_ERROR'],
        ['gets no answer', () => HttpResponse.error(), 'UNCAUGHT_ERROR'],
    ])('keeps the input when saving %s, and can try again', async (_, failure, code) => {
        const { dialog } = await openDialog();
        server.use(http.post('/api/transactions', failure, { once: true }));
        await saveSimple(dialog);

        // The dialog hides everything behind it from assistive technology
        const failed = () => screen.queryAllByRole('alert', { hidden: true }).map(a => a.textContent);
        await waitFor(() => expect(failed()).toContainEqual(expect.stringContaining(code)));
        expect(within(dialog).getByLabelText('Amount')).toHaveValue('15');
        expect(await stored()).toHaveLength(0);

        await userEvent.click(button('Save', dialog));
        await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
        expect(await stored()).toHaveLength(1);
    });

    it('keeps what was typed while other data is loading', async () => {
        const { store, dialog } = await openDialog();
        const comment = within(dialog).getByRole('textbox', { name: 'Comment on transaction' });
        await userEvent.type(comment, 'Groceries');
        act(() => void store.dispatch(TagStore(['a tag that has just been loaded'])));
        expect(comment).toHaveValue('Groceries');
    });

    it('switches to several operations when accounts of different currencies arrive late', async () => {
        const { store, dialog } = await openDialog();
        const accounts = store.getState().account.accountList;
        const [wallet, usdWallet] = ['Wallet', 'Wallet USD'].map(name => accounts.find(a => a.name === name)?.id);
        act(() => void store.dispatch(AccountsStore([])));
        const operations = [
            { account_id: wallet as number, amount: -100, rate: 1 },
            { account_id: usdWallet as number, amount: 200, rate: 0.5 },
        ];
        act(() => void store.dispatch(TransactionEdit({ id: 1, timestamp: '2017-02-04T10:00:00', operations })));
        const tab = within(dialog).getByRole('tab', { name: 'Multiple operations' });
        expect(tab).toHaveAttribute('aria-selected', 'false');
        act(() => void store.dispatch(AccountsStore(accounts)));
        expect(tab).toHaveAttribute('aria-selected', 'true');
    });
});
