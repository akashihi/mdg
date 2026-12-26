import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import moment from 'moment';
import { beforeEach, describe, expect, it } from 'vitest';
import type { Account, BudgetEntry, ShortBudget } from '../../../src/js/api/model';
import { choose, renderApp, selects } from '../../support/app';
import { api } from '../../support/backend';
import { createBudget, createHousehold } from '../../support/seed';

const beginning = moment().startOf('month').format('YYYY-MM-DD');
const end = moment().endOf('month').format('YYYY-MM-DD');
const id = Number(moment().startOf('month').format('YYYYMMDD'));
const currentTitle = `Budget for: ${beginning} - ${end}`;

const button = (name: string | RegExp) => screen.getByRole('button', { name });
// The budget operations are folded, and only the arrow unfolds them
const unfoldOperations = () => userEvent.click(screen.getAllByTestId('ExpandMoreIcon')[0]);
const budgetIds = async () => (await api('GET', '/budgets')).budgets.map((b: ShortBudget) => b.id);

describe('Budget page', () => {
    let rent: Account;

    beforeEach(async () => {
        const { addTransaction, ...household } = await createHousehold();
        rent = household.rent;
        await addTransaction('Transaction:Rent:V1', { timestamp: moment().format('YYYY-MM-DDTHH:mm:ss') });
    });

    const createCurrentBudget = () => createBudget('Budget:Feb:V1', { term_beginning: beginning, term_end: end });
    const entry = async () => screen.findByText(/^Rent/).then(e => e.closest('.MuiGrid-container') as HTMLElement);

    it('shows the current budget with its entries', async () => {
        await createCurrentBudget();
        renderApp('/budget');

        expect(await screen.findByText(currentTitle)).toBeInTheDocument();
        expect(screen.getByText('150 of 0')).toBeInTheDocument(); // Income
        expect(screen.getByText('100 of 0')).toBeInTheDocument(); // Expenses
        expect(within(await entry()).getByText('100')).toBeInTheDocument();
    });

    it('shows entries without any amounts only on demand', async () => {
        await createCurrentBudget();
        renderApp('/budget');
        await entry();
        expect(screen.queryByText(/^Schemathesis expense/)).not.toBeInTheDocument();
        await userEvent.click(button('Show empty entries'));
        expect(await screen.findByText(/^Schemathesis expense/)).toBeInTheDocument();
    });

    it('saves a planned amount when leaving its field', async () => {
        await createCurrentBudget();
        renderApp('/budget');
        const amount = (await entry()).querySelector('input[id^=budgetentry]') as HTMLInputElement;
        await userEvent.clear(amount);
        await userEvent.type(amount, '900');
        await userEvent.tab();

        expect(await screen.findByText('100 of 900')).toBeInTheDocument();
        const { budget_entries } = await api('GET', `/budgets/${id}/entries`);
        expect(budget_entries.find((e: BudgetEntry) => e.account_id === rent.id).expected_amount).toBe(900);
    });

    it('clears the date of an entry', async () => {
        await createCurrentBudget();
        const { budget_entries } = await api('GET', `/budgets/${id}/entries`);
        const planned = budget_entries.find((e: BudgetEntry) => e.account_id === rent.id);
        const url = `/budgets/${id}/entries/${planned.id}`;
        await api('PUT', url, { ...planned, distribution: 'SINGLE', dt: beginning });
        expect((await api('GET', url)).dt).toBe(beginning);

        renderApp('/budget');
        await userEvent.click((await entry()).querySelector('.react-date-picker__clear-button')!);
        await waitFor(async () => expect((await api('GET', url)).dt ?? null).toBeNull());
    });

    it('creates a budget, for the current month by default', async () => {
        renderApp('/budget');
        await waitFor(() => expect(selects()[0]).not.toHaveAttribute('aria-disabled'));
        await unfoldOperations();
        await userEvent.click(button('Create budget'));
        expect(await screen.findByText(currentTitle)).toBeInTheDocument();
        expect(await budgetIds()).toContain(id);
    });

    it('refuses to create an overlapping budget', async () => {
        await createCurrentBudget();
        renderApp('/budget');
        await screen.findByText(currentTitle);
        await unfoldOperations();
        await userEvent.click(button('Create budget'));
        expect(await screen.findByText('Budget is overlapping with existing budgets')).toBeInTheDocument();
    });

    it('switches to another budget', async () => {
        await createCurrentBudget();
        renderApp('/budget');
        await screen.findByText(currentTitle);
        await choose(selects()[0], '2031-01-01 - 2031-01-31');
        await userEvent.click(screen.getByText('Select budget'));
        expect(await screen.findByText('Budget for: 2031-01-01 - 2031-01-31')).toBeInTheDocument();
    });

    it('deletes the selected budget', async () => {
        await createCurrentBudget();
        renderApp('/budget');
        await screen.findByText(currentTitle);
        await unfoldOperations();
        await userEvent.click(button('Delete selected budget'));
        await waitFor(() => expect(screen.queryByText(currentTitle)).not.toBeInTheDocument());
        expect(await budgetIds()).toEqual([20310101]);
    });

    it('names an entry after its account and currency', async () => {
        await createCurrentBudget();
        renderApp('/budget');
        expect((await screen.findByText(/^Rent/)).textContent).toMatch(/^Rent\s\(€\)$/);
    });
});
