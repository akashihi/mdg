const assert = require('assert');
const pactum = require('pactum');
const { int, expression } = require('pactum-matchers');

describe('Category operations', () => {
    const e2e = pactum.e2e('Category operations');

    after(async () => {
        await e2e.cleanup();
    });

    it('Create category', async () => {
        await e2e.step('Post category')
            .spec('Create Category', { '@DATA:TEMPLATE@': 'Category:Basic:V1' })
            .stores('CategoryID', 'id')
            .expectJsonMatch({id: int()})
            .expectJsonLike({ '@DATA:TEMPLATE@': 'Category:Basic:V1' });
    });

    it('List categories', async () => {
        await e2e.step('List categories')
            .spec('read')
            .get('/categories')
            .expectJsonMatch('categories[*].id', expression('$S{CategoryID}', '$V.includes($S{CategoryID})'));
    });

    it('Read category', async () => {
        await e2e.step('Read category')
            .spec('Get Category Tree', '$S{CategoryID}')
            .expectJsonMatch({id: int()})
            .expectJsonLike({ '@DATA:TEMPLATE@': 'Category:Basic:V1' });
    });

    it('Update category', async () => {
        await e2e.step('Update category')
            .spec('update')
            .put('/categories/{id}')
            .withPathParams('id', '$S{CategoryID}')
            .withJson({
                '@DATA:TEMPLATE@': 'Category:Basic:V1',
                '@OVERRIDES@': {
                    name: 'Salary'
                }
            })
            .expectJson('name', 'Salary');

        await e2e.step('Read updated category')
            .spec('Get Category Tree', '$S{CategoryID}')
            .expectJson('name', 'Salary');
    });

    it('Categories are listed by type: asset, income, expense', async () => {
        const create = overrides => pactum.spec('Create Category', { '@DATA:TEMPLATE@': 'Category:Basic:V1', '@OVERRIDES@': overrides }).returns('id');
        // The expense category has the better priority, but still goes after the income one
        const expense = await create({ account_type: 'EXPENSE', name: 'Order expense', priority: 1 });
        const income = await create({ account_type: 'INCOME', name: 'Order income', priority: 100 });

        const types = await pactum.spec('read').get('/categories').returns('categories[*].account_type');

        await pactum.spec('delete').delete(`/categories/${expense}`);
        await pactum.spec('delete').delete(`/categories/${income}`);
        const order = ['ASSET', 'INCOME', 'EXPENSE'];
        assert.deepStrictEqual([...new Set(types)], order);
        assert.deepStrictEqual(types, [...types].sort((l, r) => order.indexOf(l) - order.indexOf(r)));
    });

    it('Delete non-existent category', async () => {
        await pactum.spec('expect error', { statusCode: 404, code: 'CATEGORY_NOT_FOUND', instance: '/categories/999999999' })
            .delete('/categories/999999999');
    });

    it('Delete category', async () => {
        await e2e.step('Delete category')
            .spec('delete')
            .delete('/categories/{id}')
            .withPathParams('id', '$S{CategoryID}');

        await e2e.step('List categories')
            .spec('read')
            .get('/categories')
            .expectJsonMatch('categories[*].id', expression('$S{CategoryID}', '!$V.includes($S{CategoryID})'));
    });
});
