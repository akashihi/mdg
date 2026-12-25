import { readFileSync, readdirSync } from 'fs';
import { join } from 'path';
import { Account, Budget, Category, Transaction } from '../../src/js/api/model';
import { api } from './backend';

// The same fixtures the api-test suite uses, keyed like "Account:Asset:V1"
const TEMPLATES = join(__dirname, '..', '..', '..', 'api-test', 'data', 'templates');
const templates: Record<string, object> = Object.assign(
    {},
    ...readdirSync(TEMPLATES)
        .filter(name => name.endsWith('.json'))
        .map(name => JSON.parse(readFileSync(join(TEMPLATES, name), 'utf8')))
);

export function template(name: string, ids: Record<string, number> = {}): object {
    if (!(name in templates)) {
        throw new Error(`No api-test template ${name}`);
    }
    // Templates refer to accounts as "$S{AssetAccountID}"
    return JSON.parse(JSON.stringify(templates[name]), (_, value) => {
        const reference = typeof value === 'string' && /^\$S\{(\w+)}$/.exec(value);
        if (!reference) {
            return value;
        }
        if (!(reference[1] in ids)) {
            throw new Error(`Template ${name} needs ${reference[1]}`);
        }
        return ids[reference[1]];
    });
}

// The UI always sends both flags, while the income and expense templates leave them out
export const createAccount = (name: string, changes: object = {}): Promise<Account> =>
    api('POST', '/accounts', { favorite: false, operational: false, ...template(name), ...changes });

export const createCategory = (changes: object = {}): Promise<Category> =>
    api('POST', '/categories', { ...template('Category:Basic:V1'), ...changes });

export const createBudget = (name: string, changes: object = {}): Promise<Budget> =>
    api('POST', '/budgets', { ...template(name), ...changes });

export interface Household {
    wallet: Account;
    usdWallet: Account;
    salary: Account;
    rent: Account;
    addTransaction: (name: string, changes?: object) => Promise<Transaction>;
}

/** EUR and USD asset accounts, plus an income and an expense account. */
export async function createHousehold(): Promise<Household> {
    const wallet = await createAccount('Account:Asset:V1');
    const usdWallet = await createAccount('Account:Asset:USD:V1');
    const salary = await createAccount('Account:Income:V1');
    const rent = await createAccount('Account:Expense:V1');
    const ids = {
        AssetAccountID: wallet.id,
        AssetUSDAccountID: usdWallet.id,
        IncomeAccountID: salary.id,
        ExpenseAccountID: rent.id,
    };
    return {
        wallet,
        usdWallet,
        salary,
        rent,
        addTransaction: (name, changes = {}) => api('POST', '/transactions', { ...template(name, ids), ...changes }),
    };
}
