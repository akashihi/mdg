import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import moment from 'moment';
import { describe, expect, it } from 'vitest';
import { renderApp } from '../../support/app';
import { api } from '../../support/backend';
import { createBudget, createHousehold } from '../../support/seed';

const now = () => moment().format('YYYY-MM-DDTHH:mm:ss');

describe('Overview page', () => {
    it('shows the default widgets', async () => {
        const { addTransaction } = await createHousehold();
        await addTransaction('Transaction:Rent:V1', { comment: 'Flat', timestamp: now() });
        await createBudget('Budget:Feb:V1', {
            term_beginning: moment().startOf('month').format('YYYY-MM-DD'),
            term_end: moment().endOf('month').format('YYYY-MM-DD'),
        });
        renderApp('/');

        expect(await screen.findByText('Flat')).toBeInTheDocument();
        expect(await screen.findByText(/^Budget for:/)).toBeInTheDocument();
        expect(screen.getByText('Overall financial grade')).toBeInTheDocument();
        const current = (await screen.findByText(/Current:/)).closest('li') as HTMLElement;
        expect(current).toHaveTextContent('50 €');
        expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    });

    it('tells when there is no current budget', async () => {
        renderApp('/');
        expect(await screen.findByRole('alert')).toHaveTextContent('BUDGET_NOT_FOUND');
        expect(screen.getByText('Budget data not available')).toBeInTheDocument();
    });

    it('shows the widgets chosen in the settings', async () => {
        await createHousehold();
        const value = '{"lt":"accounts","rt":"asset","lb":"finance","rb":"transactions"}';
        await api('PUT', '/settings/ui.overviewpanel.widgets', { id: 'ui.overviewpanel.widgets', value });
        renderApp('/');
        // Only favorite accounts are listed
        expect(await screen.findByText('Wallet')).toBeInTheDocument();
        expect(screen.queryByText('Wallet USD')).not.toBeInTheDocument();
    });

    it('lists rates to the primary currency', async () => {
        renderApp('/');
        const rates = screen.getByText('Currency rates').closest('ul') as HTMLElement;
        expect(await within(rates).findByText('USD')).toBeInTheDocument();
        expect(within(rates).queryByText('EUR')).not.toBeInTheDocument();
    });

    it.each([
        ['Budget', 'Show empty entries'],
        ['Transactions', 'Show operations'],
        ['Accounts', 'Add account'],
        ['Settings', 'Start reindex'],
    ])('links to %s', async (page, content) => {
        renderApp('/');
        await userEvent.click(screen.getByRole('link', { name: page }));
        expect(await screen.findByRole('button', { name: content, hidden: true })).toBeInTheDocument();
    });
});
