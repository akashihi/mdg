import { createSelector } from 'reselect';

import { getLastTransactions } from './StateGetters';
import moment from 'moment';
import type {
    EnrichedOperation,
    EnrichedTransaction,
    Operation,
    Transaction,
    TransactionSummary,
} from '../api/models/Transaction';

export const selectLastTransactions = createSelector([getLastTransactions], enrichTransaction);

// Data preparation functions
export function enrichTransaction(transactions: Transaction[]): EnrichedTransaction[] {
    return transactions.map((item: Transaction): EnrichedTransaction => {
        const dt = timestampToFormattedDate(item.timestamp);
        const summary = calculateTransactionTotals(item);
        const accountNames = renderTransactionAccountList(item);
        const ops = item.operations.map(o => enrichOperation(o));
        return {
            ...item,
            ...{
                dt: dt,
                accountNames: accountNames,
                summary: summary,
                operations: ops,
            },
        };
    });
}

function timestampToFormattedDate(ts: string): string {
    return moment(ts).format('YYYY-MM-DD');
}

const enrichOperation = (op: Operation): EnrichedOperation => {
    let color = 'black';
    if (op.account) {
        switch (op.account.account_type) {
            case 'INCOME':
                color = 'lime';
                break;
            case 'ASSET':
                color = 'orange';
                break;
            case 'EXPENSE':
                color = 'red';
                break;
        }
    }
    return { ...op, color: color };
};

const renderTransactionAccountList = (transaction: Transaction): string => {
    // Tx account list should include only non-asset
    // account.
    // If transaction is built only of asset accounts,
    // they should be used
    const nonAssetAccounts = transaction.operations
        .map(o => o.account)
        .filter(a => a !== undefined)
        .filter(a => a.account_type !== 'ASSET');
    if (nonAssetAccounts.length > 0) {
        return nonAssetAccounts.map(a => a.name).join(', ');
    }
    return transaction.operations.map(o => (o.account ? o.account.name : '')).join(', ');
};

const calculateTransactionTotals = (tx: Transaction): TransactionSummary => {
    // We need to calculate totals for all
    // types of accounts.
    //
    // If sum of 'asset' is positive in the tx and
    // at least one of other sums is not negative, it
    // is a 'earn' transaction.
    //
    // if sum of 'asset' is negative it's a 'spending'
    // transaction.
    //
    // if sum of 'asset' is zero and sum of 'expense' is
    // positive, it is still spending.
    //
    // In other cases it's a 'transfer' transaction.
    if (!tx.operations.some(o => o.account && o.account.account_type !== 'ASSET')) {
        //Ok, this is asset only.
        const positiveAssetSum = tx.operations
            .filter(o => o.account && o.account.account_type === 'ASSET')
            .filter(o => o.amount >= 0)
            .reduce((partialSum, o) => partialSum + o.amount * (o.rate ? o.rate : 1), 0);
        return { color: 'orange', total: positiveAssetSum };
    }
    const summary: Record<string, number> = {};
    for (const { account, amount, rate } of tx.operations) {
        if (account) {
            summary[account.account_type] = (summary[account.account_type] ?? 0) + amount * (rate ? rate : 1);
        }
    }
    const { ASSET: asset, EXPENSE: expense = 0 } = summary;
    if (asset === undefined) {
        return { color: 'black', total: 0 };
    }
    if (asset > 0 && (summary.INCOME !== 0 || summary.EXPENSE !== 0)) {
        return { color: 'lime', total: asset };
    }

    if (asset < 0) {
        return { color: 'red', total: asset };
    }

    if (asset === 0 && expense > 0) {
        return { color: 'red', total: expense };
    }

    // Default fallback
    return { color: 'black', total: asset };
};
