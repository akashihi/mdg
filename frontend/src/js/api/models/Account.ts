import type { Currency, Category } from '../model';

export type AccountType = 'ASSET' | 'INCOME' | 'EXPENSE';

export interface Account {
    readonly id: number;
    readonly account_type: AccountType;
    readonly currency_id: number;
    readonly currency?: Currency;
    readonly category_id?: number | null;
    readonly category?: Category;
    readonly name: string;
    readonly balance: number;
    readonly primary_balance: number;
    readonly hidden?: boolean | null;
    readonly operational?: boolean | null;
    readonly favorite?: boolean | null;
}

// The balances are calculated by the backend, so the account editor has none
export type EditedAccount = Omit<Account, 'balance' | 'primary_balance'>;

export interface AccountTreeNode {
    readonly id?: number;
    readonly name?: string;
    readonly accounts: Account[];
    readonly categories: AccountTreeNode[];
}

export interface AccountTree {
    readonly asset: AccountTreeNode;
    readonly income: AccountTreeNode;
    readonly expense: AccountTreeNode;
}

export interface AccountStatus {
    readonly id: number;
    readonly deletable: boolean;
}
