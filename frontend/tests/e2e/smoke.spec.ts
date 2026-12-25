import type { Locator, Page } from '@playwright/test';
import moment from 'moment';
import { api } from '../support/backend';
import { createBudget, createHousehold } from '../support/seed';
import { expect, test } from './fixtures';

const createCurrentBudget = () =>
    createBudget('Budget:Feb:V1', {
        term_beginning: moment().startOf('month').format('YYYY-MM-DD'),
        term_end: moment().endOf('month').format('YYYY-MM-DD'),
    });

/** Accounts, a budget for this month and a transaction, so no page is empty. */
async function seed() {
    const household = await createHousehold();
    const timestamp = moment().format('YYYY-MM-DDTHH:mm:ss');
    await household.addTransaction('Transaction:Rent:V1', { comment: 'Flat', timestamp });
    await createCurrentBudget();
    return household;
}

/** The size on screen, which jsdom can't tell. */
async function expectDrawn(locator: Locator) {
    await expect(locator).toBeVisible();
    const box = await locator.boundingBox();
    expect(box?.width).toBeGreaterThan(50);
    expect(box?.height).toBeGreaterThan(50);
}

async function choose(page: Page, select: Locator, option: string) {
    await select.click();
    await page.getByRole('listbox').getByRole('option', { name: option, exact: true }).first().click();
    await expect(page.getByRole('listbox')).toBeHidden();
}

test('every page opens from the menu and by its address', async ({ page }) => {
    await seed();
    const pages: [string, string, Locator][] = [
        ['Budget', '/budget', page.getByText('Rent (€)')],
        ['Transactions', '/transactions', page.getByRole('cell', { name: 'Flat' })],
        ['Reports', '/reports', page.getByRole('tab', { name: 'Asset report' })],
        ['Accounts', '/accounts', page.getByText('Wallet USD')],
        ['Settings', '/settings', page.getByRole('button', { name: 'Start reindex' })],
    ];
    await page.goto('/');
    for (const [link, address, content] of pages) {
        await page.getByRole('link', { name: link }).click();
        await expect(page).toHaveURL(address);
        await expect(content).toBeVisible();
        await page.reload();
        await expect(content).toBeVisible();
    }
});

test('the overview draws its gauge', async ({ page }) => {
    await seed();
    await page.goto('/');
    await expect(page.getByText('Overall financial grade')).toBeVisible();
    await expectDrawn(page.locator('svg.speedometer').first());
    await expect(page.locator('svg.speedometer .pointer path').first()).toBeVisible();
});

test('the reports draw their charts', async ({ page }) => {
    const { addTransaction } = await seed();
    // The current week may not be over, so there has to be something older
    const timestamp = moment().subtract(12, 'days').format('YYYY-MM-DDTHH:mm:ss');
    await addTransaction('Transaction:Rent:V1', { timestamp });
    // Reports read a materialized view that is only refreshed on request
    await api('PUT', '/settings/mnt.reporting.refresh', { id: 'mnt.reporting.refresh', value: 'true' });
    await page.goto('/reports');
    for (const report of ['Asset report', 'Budget report', 'Incomes report', 'Expenses report']) {
        await page.getByRole('tab', { name: report }).click();
        const charts = page.locator('.highcharts-container');
        await expectDrawn(charts.first());
        // Without data a chart has axes, but no series. This includes the charts in folded sections
        await expect(charts.filter({ hasNot: page.locator('.highcharts-series') })).toHaveCount(0);
    }
});

test('a transaction added in the dialog changes the balance', async ({ page }) => {
    await createHousehold();
    await createCurrentBudget(); // Without one the app reports an error
    await page.goto('/accounts');
    await expect(page.getByText('Total: 0 €')).toBeVisible();

    await page.getByRole('button', { name: 'Add transaction' }).click();
    const dialog = page.getByRole('dialog');
    const selects = dialog.locator('[aria-haspopup="listbox"]');
    await choose(page, selects.nth(0), 'Salary (€)');
    await choose(page, selects.nth(1), 'Wallet (€)');
    await dialog.getByLabel('Amount').fill('100+50=');
    await expect(dialog.getByLabel('Amount')).toHaveValue('150');
    await dialog.getByRole('textbox', { name: 'Comment on transaction' }).fill('Paycheck');
    await dialog.getByRole('button', { name: 'Save' }).click();
    await expect(dialog).toBeHidden();

    await expect(page.getByText('Total: 150 €')).toBeVisible();
    await page.getByRole('link', { name: 'Transactions' }).click();
    await expect(page.getByRole('cell', { name: 'Paycheck' })).toBeVisible();
});
