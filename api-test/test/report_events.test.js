const assert = require('node:assert/strict');
const pactum = require('pactum');
const { createTracker } = require('./cleanup');

const JANUARY = 'startDate=2017-01-01&endDate=2017-01-31';

describe('Events reports', () => {
    const tracker = createTracker();

    async function createAccount (template, name) {
        const id = await pactum.spec('Create Account', { '@DATA:TEMPLATE@': template, '@OVERRIDES@': { name } }).returns('id');
        return tracker.account(id);
    }

    async function transfer (timestamp, from, to, amount) {
        const id = await pactum.spec('Create Transaction', {
            timestamp,
            comment: 'Events report fixture',
            tags: [],
            operations: [{ account_id: from, amount: -amount }, { account_id: to, amount }]
        }).returns('id');
        tracker.transaction(id);
    }

    function report (type, query) {
        return pactum.spec('read').get(`/reports/${type}/events?${query}`).returns('.');
    }

    // Series as { name: [y, y, ...] }
    function values (body) {
        return Object.fromEntries(body.series.map(s => [s.name, s.data.map(d => d.y)]));
    }

    before(async () => {
        const salary = await createAccount('Account:Income:V1', 'Events salary');
        const cash = await createAccount('Account:Asset:V1', 'Events cash');
        const rent = await createAccount('Account:Expense:V1', 'Events rent');
        const food = await createAccount('Account:Expense:V1', 'Events food');

        await transfer('2017-01-01T00:00:00', salary, cash, 1000);
        await transfer('2017-01-02T12:00:00', cash, rent, 100);
        await transfer('2017-01-08T00:00:00', cash, rent, 7); // Exactly on a bucket edge
        await transfer('2017-01-10T12:00:00', cash, food, 5);
        await transfer('2017-01-30T12:00:00', cash, food, 3);
        await transfer('2017-01-31T23:59:59', cash, rent, 50); // The end of the last day
    });

    after(async () => {
        await tracker.cleanup();
    });

    it('Counts every transaction once, under its own bucket', async () => {
        const body = await report('expense', `${JANUARY}&granularity=7`);

        assert.deepEqual(body.dates, ['2017-01-01', '2017-01-08', '2017-01-15', '2017-01-22', '2017-01-29', '2017-01-31']);
        assert.deepEqual(values(body), {
            'Events food': [0, 5, 0, 0, 3, 0],
            'Events rent': [100, 7, 0, 0, 0, 50]
        });
        body.series.forEach(s => assert.equal(s.type, 'column'));
    });

    it('Does not repeat the end date when the step lands on it', async () => {
        const body = await report('expense', `${JANUARY}&granularity=10`);

        assert.deepEqual(body.dates, ['2017-01-01', '2017-01-11', '2017-01-21', '2017-01-31']);
        assert.deepEqual(values(body), {
            'Events food': [5, 0, 3, 0],
            'Events rent': [107, 0, 0, 50]
        });
    });

    it('Reports income as positive amounts', async () => {
        const body = await report('income', `${JANUARY}&granularity=10`);

        assert.deepEqual(values(body), { 'Events salary': [1000, 0, 0, 0] });
    });

    it('Collapsing granularities leave only the range bounds', async () => {
        for (const granularity of [0, 2147483647]) {
            const body = await report('expense', `${JANUARY}&granularity=${granularity}`);

            assert.deepEqual(body.dates, ['2017-01-01', '2017-01-31']);
            assert.deepEqual(values(body), { 'Events food': [8, 0], 'Events rent': [107, 50] });
        }
    });

    it('Reports a single day', async () => {
        const body = await report('expense', 'startDate=2017-01-10&endDate=2017-01-10&granularity=1');

        assert.deepEqual(body.dates, ['2017-01-10']);
        assert.deepEqual(values(body), { 'Events food': [5] });
    });

    it('Has no series for a reversed or an idle range', async () => {
        const reversed = await report('expense', 'startDate=2017-01-31&endDate=2017-01-01&granularity=1');
        assert.deepEqual(reversed, { dates: ['2017-01-01'], series: [] });

        const idle = await report('expense', 'startDate=2017-01-15&endDate=2017-01-16&granularity=1');
        assert.deepEqual(idle, { dates: ['2017-01-15', '2017-01-16'], series: [] });
    });

    it('Clips a range of centuries to the recorded history', async () => {
        const body = await report('expense', 'startDate=0067-01-03&endDate=3377-11-01&granularity=1');

        assert.equal(body.dates[0], '2017-01-01');
        assert.equal(body.dates[body.dates.length - 1], '3377-11-01');
        assert.ok(body.dates.length < 20000);
        const rent = values(body)['Events rent'];
        assert.equal(rent.length, body.dates.length);
        assert.equal(rent.reduce((sum, y) => sum + y, 0), 157);
    }).timeout(10000);

    it('Structure reports cover the whole end date and agree with the events reports', async () => {
        const expected = {
            income: { 'Events salary': 1000 },
            expense: { 'Events food': 8, 'Events rent': 157 }
        };
        for (const type of ['income', 'expense']) {
            const structure = await pactum.spec('read').get(`/reports/${type}/accounts?${JANUARY}`).returns('.');
            const accounts = structure.series.filter(e => e.name.startsWith('Events '));
            assert.deepEqual(Object.fromEntries(accounts.map(e => [e.name, e.value])), expected[type]);

            const events = values(await report(type, `${JANUARY}&granularity=7`));
            const totals = Object.entries(events).map(([name, data]) => [name, data.reduce((sum, y) => sum + y, 0)]);
            assert.deepEqual(Object.fromEntries(totals), expected[type]);
        }
    });
});
