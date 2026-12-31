import moment from 'moment';
import { describe, expect, it } from 'vitest';
import type { Account, Budget } from '../../src/js/api/model';
import type { RootState } from '../../src/js/reducers/rootReducer';
import store from '../../src/js/reducers/rootReducer';
import {
    selectAccountCurrencies,
    selectAccountNames,
    selectAccountTotals,
    selectExpenseAccount,
    selectFavoriteAccounts,
    selectIncomeAccount,
} from '../../src/js/selectors/AccountSelector';
import { selectIsNextBudgetPageAvailable, selectSelectedBudgetId } from '../../src/js/selectors/BudgetSelector';
import {
    selectActiveCurrencies,
    selectInactiveCurrencies,
    selectPrimaryCurrencyName,
} from '../../src/js/selectors/CurrencySelector';
import { selectActiveRatesWithNames } from '../../src/js/selectors/RateSelector';

type Changes = { [K in keyof RootState]?: Partial<RootState[K]> };

function stateWith(changes: Changes): RootState {
    const slices = Object.entries(store.getState());
    return Object.fromEntries(
        slices.map(([key, slice]) => [key, { ...slice, ...changes[key as keyof RootState] }])
    ) as unknown as RootState;
}

const account = (id: number, changes: Partial<Account>): Account => ({
    id,
    name: `Account ${id}`,
    account_type: 'ASSET',
    currency_id: 978,
    balance: 0,
    primary_balance: 0,
    operational: false,
    favorite: false,
    ...changes,
});

describe('account selectors', () => {
    const state = stateWith({
        account: {
            accountList: [
                account(1, { primary_balance: 0.1, favorite: true, operational: true }),
                account(2, { primary_balance: 0.2, favorite: true, hidden: true }),
                account(3, { primary_balance: 5, operational: true, currency_id: 840 }),
                account(4, { primary_balance: 1000, account_type: 'INCOME' }),
                account(5, { primary_balance: 2000, account_type: 'EXPENSE' }),
            ],
        },
    });

    it('totals only assets, without rounding artifacts', () => {
        expect(selectAccountTotals(state)).toEqual({ total: 5.3, favorite: 0.3, operational: 5.1 });
    });

    it('splits accounts by type and leaves hidden ones out of favorites', () => {
        expect(selectIncomeAccount(state).map(a => a.id)).toEqual([4]);
        expect(selectExpenseAccount(state).map(a => a.id)).toEqual([5]);
        expect(selectFavoriteAccounts(state).map(a => a.id)).toEqual([1]);
    });

    it('maps ids to names and currencies', () => {
        expect(selectAccountNames(state)[3]).toBe('Account 3');
        expect(selectAccountCurrencies(state)[3]).toBe(840);
    });
});

describe('budget selectors', () => {
    const budget = (id: number) => ({ id }) as Budget;

    it('prefers the selected budget, then the current one, then today', () => {
        const id = (changes: Changes['budget']) => selectSelectedBudgetId(stateWith({ budget: changes }));
        expect(id({ selectedBudget: budget(20170204), currentBudget: budget(20170301) })).toBe(20170204);
        expect(id({ currentBudget: budget(20170301) })).toBe(20170301);
        expect(id({})).toBe(Number(moment().format('YYYYMMDD')));
    });

    it('offers a next page only while budgets remain', () => {
        const next = (budgetCursorNext?: string, remainingBudgets?: number) =>
            selectIsNextBudgetPageAvailable(stateWith({ budget: { budgetCursorNext, remainingBudgets } }));
        expect(next('cursor', 2)).toBe(true);
        expect(next('', 0)).toBe(false);
        expect(next()).toBe(false);
    });
});

describe('currency and rate selectors', () => {
    const state = stateWith({
        currency: {
            currencies: [
                { id: 978, code: 'EUR', name: 'Euro', active: true },
                { id: 840, code: 'USD', name: 'Dollar', active: true },
                { id: 826, code: 'GBP', name: 'Pound', active: false },
            ],
        },
        setting: { primaryCurrency: 978 },
        rate: {
            rateList: [
                { id: 1, from: 840, to: 978, rate: 0.9, beginning: new Date(), end: new Date() },
                { id: 2, from: 978, to: 840, rate: 1.1, beginning: new Date(), end: new Date() },
                { id: 3, from: 826, to: 978, rate: 1.2, beginning: new Date(), end: new Date() },
            ],
        },
    });

    it('splits currencies by activity', () => {
        expect(selectActiveCurrencies(state).map(c => c.code)).toEqual(['EUR', 'USD']);
        expect(selectInactiveCurrencies(state).map(c => c.code)).toEqual(['GBP']);
    });

    it('names the primary currency once it is known', () => {
        expect(selectPrimaryCurrencyName(state)).toBe('Euro');
        expect(selectPrimaryCurrencyName(stateWith({}))).toBe('');
    });

    it('keeps rates of active currencies to the primary one, with their codes', () => {
        expect(selectActiveRatesWithNames(state)).toMatchObject([{ id: 1, currencyCode: 'USD' }]);
    });
});
