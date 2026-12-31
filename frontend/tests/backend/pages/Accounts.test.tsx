import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import type { Account } from '../../../src/js/api/model';
import { choose, renderApp, selects } from '../../support/app';
import { api } from '../../support/backend';
import { createAccount, createHousehold } from '../../support/seed';

const button = (name: string | RegExp, container?: HTMLElement) =>
    (container ? within(container) : screen).getByRole('button', { name });
// One line of the account list
const row = (name: string) => screen.getByText(name).closest('.MuiGrid-container') as HTMLElement;
const storedAccount = async (id: number): Promise<Account> => api('GET', `/accounts/${id}`);

describe('Accounts page', () => {
    it('shows totals and balances', async () => {
        const { addTransaction } = await createHousehold();
        await addTransaction('Transaction:Rent:V1');
        renderApp('/accounts');

        expect(await screen.findByText('Total: 50 €')).toBeInTheDocument();
        expect(screen.getByText('Favorite: 50 €')).toBeInTheDocument();
        expect(screen.getByText('Operational: 50 €')).toBeInTheDocument();
        await screen.findByText('Wallet USD');
        expect(row('Wallet USD')).toHaveTextContent('0 $');
    });

    it('shows each account type on its own tab', async () => {
        await createHousehold();
        renderApp('/accounts');
        await screen.findByText('Wallet USD');

        await userEvent.click(screen.getByRole('tab', { name: 'Income accounts' }));
        expect(screen.getByText('Salary')).toBeInTheDocument();
        expect(screen.queryByText('Wallet USD')).not.toBeInTheDocument();

        await userEvent.click(screen.getByRole('tab', { name: 'Expense accounts' }));
        expect(screen.getByText('Rent')).toBeInTheDocument();
    });

    it('shows hidden accounts only on demand', async () => {
        await createAccount('Account:Asset:USD:V1');
        const koruna = await createAccount('Account:Asset:CZK:V1');
        await api('PUT', `/accounts/${koruna.id}`, { ...koruna, hidden: true }); // New accounts are always visible
        renderApp('/accounts');

        await screen.findByText('Wallet USD');
        expect(screen.queryByText('Wallet CZK')).not.toBeInTheDocument();
        await userEvent.click(button('Show hidden accounts'));
        expect(screen.getByText('Wallet CZK')).toBeInTheDocument();
    });

    it('toggles the flags of an account', async () => {
        const { id } = await createAccount('Account:Asset:USD:V1');
        renderApp('/accounts');
        await screen.findByText('Wallet USD');

        await userEvent.click(button('Not operational', row('Wallet USD')));
        await waitFor(() => expect(button('Operational', row('Wallet USD'))).toBeInTheDocument());
        expect(await storedAccount(id)).toMatchObject({ operational: true, favorite: false });
    });

    it('creates an account', async () => {
        renderApp('/accounts');
        await screen.findByText('Total: 0 €');
        await userEvent.click(button('Add account'));

        const dialog = await screen.findByRole('dialog');
        const [type, currency] = selects(dialog);
        await choose(type, 'Income account');
        await choose(currency, '$');
        await userEvent.type(within(dialog).getByRole('textbox', { name: 'Account name' }), 'Dividends');
        await userEvent.click(button('Save', dialog));

        await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
        await userEvent.click(screen.getByRole('tab', { name: 'Income accounts' }));
        await waitFor(() => expect(row('Dividends')).toHaveTextContent('0 $'));
    });

    it('does not save an account without a name', async () => {
        renderApp('/accounts');
        await screen.findByText('Total: 0 €');
        await userEvent.click(button('Add account'));

        const dialog = await screen.findByRole('dialog');
        await userEvent.click(button('Save', dialog));
        expect(await within(dialog).findAllByText('Required!')).not.toHaveLength(0);
        const { accounts } = await api('GET', '/accounts');
        expect(accounts.map((a: Account) => a.name)).toEqual(['Schemathesis expense']);
    });

    it('deletes an unused account', async () => {
        await createAccount('Account:Asset:USD:V1');
        renderApp('/accounts');
        await screen.findByText('Wallet USD');
        await userEvent.click(button('Edit', row('Wallet USD')));

        const dialog = await screen.findByRole('dialog');
        await waitFor(() => expect(button('Delete', dialog)).toBeEnabled());
        await userEvent.click(button('Delete', dialog));
        await waitFor(() => expect(screen.queryByText('Wallet USD')).not.toBeInTheDocument());
    });

    it('offers no deletion of an account in use', async () => {
        const { addTransaction } = await createHousehold();
        await addTransaction('Transaction:MultiCurrency:V1');
        renderApp('/accounts');
        await screen.findByText('Wallet USD');
        await userEvent.click(button('Edit', row('Wallet USD')));

        const dialog = await screen.findByRole('dialog');
        await waitFor(() => expect(within(dialog).queryByRole('progressbar')).not.toBeInTheDocument());
        expect(button('Delete', dialog)).toBeDisabled();
    });
});
