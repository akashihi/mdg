const assert = require('node:assert/strict');
const pactum = require('pactum');
const { createAccountForTransaction } = require('./transaction.handler');
const { createTracker } = require('./cleanup');

// The backend reads its own local date, so the day is formatted in local time too.
function day (offset) {
    const date = new Date();
    date.setDate(date.getDate() + offset);
    const pad = n => String(n).padStart(2, '0');
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

describe('Finance evaluation report', () => {
    const tracker = createTracker();

    async function transfer (timestamp, from, to, amount) {
        const id = await pactum.spec('Create Transaction', {
            timestamp,
            comment: 'Evaluation fixture',
            tags: [],
            operations: [{ account_id: from, amount: -amount }, { account_id: to, amount }]
        }).returns('id');
        tracker.transaction(id);
    }

    // The amounts are huge so that anything another suite left behind disappears in rounding.
    before(async () => {
        await createAccountForTransaction();
        tracker.accountsFromStore('IncomeAccountID', 'AssetAccountID', 'ExpenseAccountID');

        await transfer(`${day(-1)}T12:00:00`, '$S{IncomeAccountID}', '$S{AssetAccountID}', 3000000000);
        await transfer(`${day(0)}T23:59:59`, '$S{AssetAccountID}', '$S{ExpenseAccountID}', 2400000000);
    });

    after(async () => {
        await tracker.cleanup();
    });

    it("Takes today's transactions into account", async () => {
        const report = await pactum.spec('read').get('/reports/evaluation').returns('.');

        // A fifth of the income is left; without today's expense it would be the maximum of 3
        assert.equal(report.income, 2);
        // The assets last for 0.6 of a month out of 12; without today's expense it would be 25
        assert.equal(report.cash, 5);
    });
});
