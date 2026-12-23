const pactum = require('pactum');
const { gt } = require('pactum-matchers');
const { createAccountForTransaction } = require('./transaction.handler');
const { createTracker } = require('./cleanup');

// The frontend posts new objects with `id: -1`. The identifier belongs to the server, so whatever
// a client sends there on creation is ignored.
const CLIENT_IDS = [-1, 999999999];

describe('Client supplied id on creation', () => {
    const e2e = pactum.e2e('Client supplied id on creation');
    const tracker = createTracker();

    after(async () => {
        await e2e.cleanup();
        await tracker.cleanup();
    });

    CLIENT_IDS.forEach((id) => {
        it(`Account is created with a server side id instead of ${id}`, async () => {
            await e2e.step(`Create account with id ${id}`)
                .spec('create')
                .post('/accounts')
                .withJson({ id, account_type: 'EXPENSE', currency_id: 978, name: 'Client id' })
                .expectJsonMatch({ id: gt(0) })
                .expect(ctx => { if (ctx.res.json.id === id) { throw new Error('The client id was used'); } })
                .stores('ClientIdAccountID', 'id')
                .clean()
                .delete('/accounts/$S{ClientIdAccountID}');
        });

        it(`Category is created with a server side id instead of ${id}`, async () => {
            await e2e.step(`Create category with id ${id}`)
                .spec('create')
                .post('/categories')
                .withJson({ id, account_type: 'EXPENSE', name: 'Client id', priority: 1 })
                .expectJsonMatch({ id: gt(0) })
                .expect(ctx => { if (ctx.res.json.id === id) { throw new Error('The client id was used'); } })
                .stores('ClientIdCategoryID', 'id')
                .clean()
                .delete('/categories/$S{ClientIdCategoryID}');
        });

        it(`Transaction is created with a server side id instead of ${id}`, async () => {
            await createAccountForTransaction();
            tracker.accountsFromStore('IncomeAccountID', 'AssetAccountID', 'ExpenseAccountID');

            await e2e.step(`Create transaction with id ${id}`)
                .spec('create')
                .post('/transactions')
                .withJson({
                    id,
                    timestamp: '2017-02-04T16:45:36',
                    comment: 'Client id',
                    tags: [],
                    operations: [
                        { account_id: '$S{AssetAccountID}', amount: -10 },
                        { account_id: '$S{ExpenseAccountID}', amount: 10 }
                    ]
                })
                .expectJsonMatch({ id: gt(0) })
                .expect(ctx => { if (ctx.res.json.id === id) { throw new Error('The client id was used'); } })
                .stores('ClientIdTransactionID', 'id')
                .clean()
                .delete('/transactions/$S{ClientIdTransactionID}');
        });
    });
});
