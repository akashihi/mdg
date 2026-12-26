import { Ok } from 'ts-results';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { loadNextBudgetPage } from '../../src/js/actions/BudgetActions';
import * as API from '../../src/js/api/api';
import { StoreLoadedBudgets } from '../../src/js/reducers/BudgetReducer';
import { createStore } from '../../src/js/reducers/rootReducer';

vi.mock('../../src/js/api/api', () => ({ loadBudgets: vi.fn() }));

const budget = (id: number) => ({ id, term_beginning: '', term_end: '' });

describe('loadNextBudgetPage', () => {
    beforeEach(() => {
        vi.mocked(API.loadBudgets)
            .mockReset()
            .mockResolvedValue(new Ok({ budgets: [budget(2)], self: '', first: '', next: '', left: 0 }));
    });

    it('appends the page the cursor points to', async () => {
        const store = createStore();
        store.dispatch(StoreLoadedBudgets({ data: [budget(3)], next: 'cursor', left: 1 }));
        store.dispatch(loadNextBudgetPage());
        await vi.waitFor(() => expect(store.getState().budget.budgets.map(b => b.id)).toEqual([3, 2]));
        expect(API.loadBudgets).toHaveBeenCalledWith('cursor');
    });

    it('requests nothing when there is no cursor', () => {
        createStore().dispatch(loadNextBudgetPage());
        expect(API.loadBudgets).not.toHaveBeenCalled();
    });
});
