import moment from 'moment';

import { Transaction } from '../api/models/Transaction';
import { loadAccountList } from './AccountActions';
import { loadTotalsReport } from './ReportActions';
import { loadCurrentBudget, loadSelectedBudget } from './BudgetActions';
import { selectSelectedBudgetId } from '../selectors/BudgetSelector';
import { GetStateFunc } from '../reducers/rootReducer';
import { wrap } from './base';
import * as API from '../api/api';
import {
    TransactionCreate,
    TransactionDialogClose,
    TransactionEdit,
    TransactionSave,
    TransactionSaving,
    TransactionShortListLoad,
    TransactionShortListStore,
} from '../reducers/TransactionReducer';
import { NotifyError } from '../reducers/ErrorReducer';

export function loadLastTransactions() {
    return wrap(async dispatch => {
        dispatch(TransactionShortListLoad);

        const periodParams = {
            notLater: moment(),
        };

        const result = await API.listTransactions(periodParams, 5);
        if (result.ok) {
            dispatch(TransactionShortListStore(result.val.transactions));
        } else {
            dispatch(NotifyError(result.val));
        }
    });
}

export function createTransaction() {
    return TransactionCreate();
}

export function editTransaction(tx: Transaction) {
    return TransactionEdit(tx);
}

export function closeTransactionDialog() {
    return TransactionDialogClose();
}

async function saveTransaction(tx: Transaction, dispatch) {
    dispatch(TransactionSaving(true));
    try {
        return await API.saveTransaction(tx);
    } finally {
        dispatch(TransactionSaving(false));
    }
}

// The dialog keeps its content until the transaction is stored, so nothing is lost when saving fails
export function updateTransaction(tx: Transaction, closeDialog: boolean) {
    return wrap(async (dispatch, getState: GetStateFunc) => {
        const result = await saveTransaction(tx, dispatch);
        if (result.ok) {
            if (closeDialog) {
                dispatch(closeTransactionDialog());
            } else if (getState().transaction.transactionDialogVisible) {
                dispatch(createTransaction());
            }
            await dispatch(loadAccountList());
            await dispatch(loadTotalsReport());
            await dispatch(loadCurrentBudget());
            await dispatch(loadLastTransactions());
            await dispatch(loadSelectedBudget(selectSelectedBudgetId(getState())));
            dispatch(TransactionSave(tx));
        } else {
            dispatch(NotifyError(result.val));
        }
    });
}
