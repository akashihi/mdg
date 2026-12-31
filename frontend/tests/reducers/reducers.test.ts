import { describe, expect, it } from 'vitest';
import type { Budget, ShortBudget, Transaction } from '../../src/js/api/model';
import BudgetReducer, * as B from '../../src/js/reducers/BudgetReducer';
import CurrencyReducer, { CurrenciesStore, CurrencyStatusUpdate } from '../../src/js/reducers/CurrencyReducer';
import SettingReducer, * as S from '../../src/js/reducers/SettingReducer';
import TransactionReducer, * as T from '../../src/js/reducers/TransactionReducer';

const init = { type: '@@INIT' };

describe('BudgetReducer', () => {
    const short = (id: number): ShortBudget => ({ id, term_beginning: '', term_end: '' });
    const loaded = BudgetReducer(undefined, B.StoreLoadedBudgets({ data: [short(3)], next: 'cursor', left: 1 }));
    const ids = (state: B.BudgetState) => state.budgets.map(b => b.id);

    it('selects the current budget only while nothing else is selected', () => {
        const current = B.StoreCurrentBudget({ id: 1 } as Budget);
        expect(BudgetReducer(undefined, current).selectedBudget?.id).toBe(1);
        const selected = BudgetReducer(undefined, B.StoreSelectedBudget({ id: 2 } as Budget));
        expect(BudgetReducer(selected, current)).toMatchObject({ currentBudget: { id: 1 }, selectedBudget: { id: 2 } });
    });

    it('appends the next page', () => {
        const state = BudgetReducer(loaded, B.StoreAdditionalBudgets({ data: [short(2)], next: '', left: 0 }));
        expect(ids(state)).toEqual([3, 2]);
        expect(state).toMatchObject({ budgetCursorNext: '', remainingBudgets: 0 });
    });

    it('adds a new budget first and removes budgets by id', () => {
        const added = BudgetReducer(loaded, B.AddNewBudget(short(4)));
        expect(ids(added)).toEqual([4, 3]);
        expect(ids(BudgetReducer(added, B.RemoveBudget(3)))).toEqual([4]);
    });
});

describe('CurrencyReducer', () => {
    const euro = { id: 978, code: 'EUR', name: 'Euro', active: true };
    const pound = { id: 826, code: 'GBP', name: 'Pound', active: false };
    const loaded = CurrencyReducer(undefined, CurrenciesStore([euro, pound]));

    it('changes the activity of one currency', () => {
        const state = CurrencyReducer(loaded, CurrencyStatusUpdate({ ...pound, active: true }));
        expect(state.currencies).toEqual([euro, { ...pound, active: true }]);
    });

    it('ignores a currency that is not in the list', () => {
        expect(CurrencyReducer(loaded, CurrencyStatusUpdate({ ...pound, id: 1 })).currencies).toEqual([euro, pound]);
    });
});

describe('SettingReducer', () => {
    const settings = {
        'currency.primary': '978',
        'ui.transaction.closedialog': 'false',
        'ui.language': 'de',
        'ui.overviewpanel.widgets': '{"lt":"accounts","rt":"asset","lb":"budget","rb":"finance"}',
    };

    it('converts the stored strings', () => {
        expect(SettingReducer(undefined, S.SettingsStore(settings))).toMatchObject({
            available: true,
            primaryCurrency: 978,
            closeTransactionDialog: false,
            language: 'de',
            overview: { lt: 'accounts', rt: 'asset', lb: 'budget', rb: 'finance' },
        });
    });

    it.each(['', '{', '{"lt":"unknown"}'])('keeps the default overview when the stored one is %j', broken => {
        const state = SettingReducer(undefined, S.SettingsStore({ ...settings, 'ui.overviewpanel.widgets': broken }));
        expect(state.overview).toEqual(SettingReducer(undefined, init).overview);
    });

    it('keeps the current values of settings that are missing', () => {
        const stored = SettingReducer(undefined, S.SettingsStore(settings));
        const { primaryCurrency, language, overview } = stored;
        expect(SettingReducer(stored, S.SettingsStore({}))).toMatchObject({ primaryCurrency, language, overview });
    });

    it('completes a running reindex when settings are reloaded', () => {
        const running = SettingReducer(undefined, S.InitiateReindex());
        expect(running.indexingUi).toBe(S.ReindexUiState.InProgress);
        expect(SettingReducer(running, S.SettingsStore(settings)).indexingUi).toBe(S.ReindexUiState.Complete);
        expect(SettingReducer(running, S.ReindexFail()).indexingUi).toBe(S.ReindexUiState.Failed);
    });
});

describe('TransactionReducer', () => {
    const stored: Transaction = {
        id: 5,
        timestamp: '2017-02-04T10:00:00',
        operations: [
            { account_id: 1, amount: -10.5, rate: 1 },
            { account_id: 2, amount: 21, rate: 0.5 },
        ],
    };
    const edited = TransactionReducer(undefined, T.TransactionEdit(stored));

    it('opens the dialog with text versions of the numbers', () => {
        expect(edited.transactionDialogVisible).toBe(true);
        expect(edited.editedTransaction).toMatchObject({
            id: 5,
            editedOperations: [
                { amountValue: '-10.5', rateValue: '1' },
                { amountValue: '21', rateValue: '0.5' },
            ],
        });
    });

    it('starts a new transaction empty, whatever was edited before', () => {
        const { editedTransaction } = TransactionReducer(edited, T.TransactionCreate());
        expect(editedTransaction).toMatchObject({ id: -1, comment: '' });
        expect(editedTransaction.editedOperations.map(o => o.account_id)).toEqual([-1, -1]);
    });

    it('closes the dialog', () => {
        expect(TransactionReducer(edited, T.TransactionDialogClose()).transactionDialogVisible).toBe(false);
    });
});
