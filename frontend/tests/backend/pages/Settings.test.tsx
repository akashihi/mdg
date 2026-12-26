import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import type { Category } from '../../../src/js/api/model';
import { choose, renderApp, selects } from '../../support/app';
import { api, readPreferences } from '../../support/backend';
import { createCategory } from '../../support/seed';

const button = (name: string | RegExp, container?: HTMLElement) =>
    (container ? within(container) : screen).getByRole('button', { name });
const setting = async (id: string) => (await readPreferences()).settings[id];

async function openSettings(tab?: string) {
    const store = renderApp('/settings');
    await waitFor(() => expect(store.getState().setting.primaryCurrency).toBe(978));
    await waitFor(() => expect(store.getState().category.categoryList).not.toHaveLength(0));
    if (tab) {
        await userEvent.click(screen.getByRole('tab', { name: tab }));
    }
}

describe('Settings page', () => {
    it('changes the primary currency', async () => {
        await openSettings();
        await choose(selects()[0], '$');
        await waitFor(async () => expect(await setting('currency.primary')).toBe('840'));
        await waitFor(() => expect(selects()[0]).toHaveTextContent('$'));
    });

    it('changes the transaction dialog behaviour and the language', async () => {
        await openSettings();
        expect(screen.getByRole('checkbox')).toBeChecked();
        await userEvent.click(screen.getByRole('checkbox'));
        await waitFor(() => expect(screen.getByRole('checkbox')).not.toBeChecked());
        await choose(selects()[1], 'Deutsch');
        await waitFor(async () => expect(await setting('ui.language')).toBe('de'));
        expect(await setting('ui.transaction.closedialog')).toBe('false');
    });

    it('changes one overview widget and keeps the others', async () => {
        await openSettings();
        await choose(selects()[2], 'Accounts Overview');
        await waitFor(async () =>
            expect(JSON.parse(await setting('ui.overviewpanel.widgets'))).toEqual({
                lt: 'accounts',
                rt: 'asset',
                lb: 'budget',
                rb: 'transactions',
            })
        );
    });

    it.each(['Start reindex', 'Start refresh'])('runs "%s" without an error', async name => {
        await openSettings();
        await userEvent.click(button(name));
        await waitFor(() => expect(screen.getAllByRole('progressbar', { hidden: true })[0]).not.toBeVisible());
        expect(screen.queryByText(/failed/)).not.toBeInTheDocument();
        expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    });

    it('activates and deactivates a currency', async () => {
        await openSettings('Currencies');
        const [available, active] = screen.getAllByRole('list');
        await userEvent.click(within(available).getByText('£'));
        await userEvent.click(button('>>'));
        expect(await within(active).findByText('£')).toBeInTheDocument();
        expect((await readPreferences()).activeCurrencies).toContain(826);

        await userEvent.click(within(active).getByText('£'));
        await userEvent.click(button('<<'));
        expect(await within(available).findByText('£')).toBeInTheDocument();
    });

    it('creates a category', async () => {
        await openSettings('Categories');
        await userEvent.click(button('Add new category'));
        const dialog = await screen.findByRole('dialog');
        await userEvent.type(within(dialog).getByRole('textbox', { name: 'Category name' }), 'Freelance');
        await userEvent.click(button('Save', dialog));
        expect(await screen.findByText(/^Freelance \(Income\)/)).toBeInTheDocument();
    });

    it('deletes a category', async () => {
        await createCategory();
        await openSettings('Categories');
        const label = await screen.findByText(/^Bonuses \(Expense\)/);
        await userEvent.click(within(label).getByRole('button'));
        await userEvent.click(button('Delete', await screen.findByRole('dialog')));
        await waitFor(() => expect(screen.queryByText(/^Bonuses/)).not.toBeInTheDocument());
        const { categories } = await api('GET', '/categories');
        expect(categories.map((c: Category) => c.name)).not.toContain('Bonuses');
    });
});
