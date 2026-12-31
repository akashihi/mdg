import moment from 'moment';
import { beforeEach, describe, expect, it } from 'vitest';
import {
    loadAssetReport,
    loadBudgetCashflowReport,
    loadBudgetReport,
    loadEventsReport,
    loadTotalsReport,
} from '../../../src/js/api/Reports';
import { api } from '../../support/backend';
import { expectOk } from '../../support/results';
import { createBudget, createHousehold } from '../../support/seed';

const params = {
    startDate: moment('2017-02-01'),
    endDate: moment('2017-02-28'),
    granularity: 7,
    primaryCurrencyName: '€',
};

describe('Reports API', () => {
    let budgetId: number;

    beforeEach(async () => {
        const { addTransaction } = await createHousehold();
        await addTransaction('Transaction:Rent:V1', { timestamp: '2017-02-05T10:00:00' });
        budgetId = (await createBudget('Budget:Feb:V1')).id;
        // Reports read a materialized view that is only refreshed on request
        await api('PUT', '/settings/mnt.reporting.refresh', { id: 'mnt.reporting.refresh', value: 'true' });
    });

    it.each(['assets/simple', 'assets/currency', 'assets/type', 'income/events', 'expense/events'])(
        'loads the %s report',
        async type => {
            const report = expectOk(await loadAssetReport(type, params));
            expect(report.dates[0]).toMatch(/^\d\d\. Feb' 17$/);
            expect(report.series[0].data.some(point => point.y !== 0)).toBe(true);
        }
    );

    it.each([
        ['income', 'Salary', 150],
        ['expense', 'Rent', 100],
    ])('loads the %s report by account', async (type, name, value) => {
        const report = expectOk(await loadEventsReport(type, params));
        expect(report.data).toContainEqual(expect.objectContaining({ name, value }));
    });

    it('loads the budget reports', async () => {
        expect(expectOk(await loadBudgetReport(params)).dates).not.toHaveLength(0);
        // Covers the term of the budget
        expect(expectOk(await loadBudgetCashflowReport(budgetId)).dates[0]).toBe("04. Feb' 17");
    });

    it('loads the totals', async () => {
        expect(expectOk(await loadTotalsReport()).map(r => r.primary_balance)).toContain(50);
    });
});
