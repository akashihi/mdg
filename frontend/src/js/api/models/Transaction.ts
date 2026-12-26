import type { Account } from './Account';
import type { Pageable } from './Pageable';

export interface Operation {
    // Work around over immer non-propagating draft deep enough. Should be `readonly` too
    rate?: number | null;
    // Work around over immer non-propagating draft deep enough. Should be `readonly` too
    amount: number;
    // Work around over immer non-propagating draft deep enough. Should be `readonly` too
    account_id: number;
    readonly account?: Account;
}

export interface EnrichedOperation extends Operation {
    readonly color: string;
}

export interface EditedOperation extends Operation {
    rateValue: string;
    amountValue: string;
}

export interface Transaction {
    readonly id: number;
    comment?: string | null;
    tags?: string[];
    timestamp: string;
    readonly operations: Operation[];
}

export interface TransactionSummary {
    readonly total: number;
    readonly color: string;
}

export interface EnrichedTransaction extends Transaction {
    readonly dt: string;
    readonly accountNames: string;
    readonly summary: TransactionSummary;
    readonly operations: EnrichedOperation[];
}

export interface EditedTransaction extends Transaction {
    editedOperations: EditedOperation[];
}

export interface TransactionList extends Pageable {
    readonly transactions: Transaction[];
}
