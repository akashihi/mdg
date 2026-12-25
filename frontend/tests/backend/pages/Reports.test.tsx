import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import moment from 'moment';
import { beforeEach, describe, expect, it } from 'vitest';
import { renderApp } from '../../support/app';
import { api } from '../../support/backend';
import { createBudget, createHousehold } from '../../support/seed';

const charts = () => document.querySelectorAll('.highcharts-container');

// jsdom has no layout, so this only checks that real data reaches the charts, not how they look
describe('Reports page', () => {
    beforeEach(async () => {
        const { addTransaction } = await createHousehold();
        const timestamp = moment().subtract(5, 'days').format('YYYY-MM-DDTHH:mm:ss');
        await addTransaction('Transaction:Rent:V1', { timestamp });
        await createBudget('Budget:Feb:V1', {
            term_beginning: moment().startOf('month').format('YYYY-MM-DD'),
            term_end: moment().endOf('month').format('YYYY-MM-DD'),
        });
        // Reports read a materialized view that is only refreshed on request
        await api('PUT', '/settings/mnt.reporting.refresh', { id: 'mnt.reporting.refresh', value: 'true' });
    });

    it.each(['Asset report', 'Budget report', 'Incomes report', 'Expenses report'])('draws the %s', async tab => {
        renderApp('/reports');
        await userEvent.click(screen.getByRole('tab', { name: tab }));
        await waitFor(() => expect(charts().length).toBeGreaterThan(0));
        expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    });
});
