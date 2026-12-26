import type { Result, Option } from 'ts-results';
import { Some, None } from 'ts-results';
import type * as Model from './model';
import { parseError, parseListResponse, parseResponse, updateRequestParameters } from './base';
import type { JTDSchemaType } from 'ajv/dist/jtd';
import Ajv from 'ajv/dist/jtd';
import { categoryDefinition } from './Categories';
import { currencyDefinition } from './Currency';

const ajv = new Ajv();

export type AccountDefinitions = {
    category: Model.Category;
    currency: Model.Currency;
    account: Model.Account;
};

const accountStatusSchema: JTDSchemaType<Model.AccountStatus> = {
    properties: {
        id: { type: 'uint32' },
        deletable: { type: 'boolean' },
    },
};
const accountDefinition = {
    properties: {
        id: { type: 'uint32' },
        account_type: { enum: ['ASSET', 'EXPENSE', 'INCOME'] },
        currency_id: { type: 'uint32' },
        name: { type: 'string' },
        balance: { type: 'float32' },
        primary_balance: { type: 'float32' },
    },
    optionalProperties: {
        operational: { type: 'boolean', nullable: true },
        favorite: { type: 'boolean', nullable: true },
        hidden: { type: 'boolean', nullable: true },
        category_id: { type: 'uint32', nullable: true },
        currency: { ref: 'currency' },
        category: { ref: 'category' },
    },
} satisfies JTDSchemaType<Model.Account, AccountDefinitions>;

// Everything an account refers to, for the schemas that contain accounts
export const accountDefinitions = {
    category: categoryDefinition,
    currency: currencyDefinition,
    account: accountDefinition,
};

const accountSchema: JTDSchemaType<Model.Account, AccountDefinitions> = {
    definitions: accountDefinitions,
    ref: 'account',
};
const accountListSchema: JTDSchemaType<{ accounts: Model.Account[] }, AccountDefinitions> = {
    definitions: accountDefinitions,
    properties: {
        accounts: { elements: { ref: 'account' } },
    },
};

const accountTreeSchema: JTDSchemaType<
    { asset: Model.AccountTreeNode; expense: Model.AccountTreeNode; income: Model.AccountTreeNode },
    AccountDefinitions & { accountTreeNode: Model.AccountTreeNode }
> = {
    definitions: {
        ...accountDefinitions,
        accountTreeNode: {
            properties: {
                accounts: { elements: { ref: 'account' } },
                categories: { elements: { ref: 'accountTreeNode' } },
            },
            optionalProperties: {
                id: { type: 'int32' },
                name: { type: 'string' },
            },
        },
    },
    properties: {
        asset: { ref: 'accountTreeNode' },
        income: { ref: 'accountTreeNode' },
        expense: { ref: 'accountTreeNode' },
    },
};
const accountParse = ajv.compileParser<Model.Account>(accountSchema);
const accountListParse = ajv.compileParser<Record<string, Model.Account[]>>(accountListSchema);
const accountStatusParse = ajv.compileParser<Model.AccountStatus>(accountStatusSchema);
const accountTreeParse = ajv.compileParser<Record<string, Model.AccountTreeNode>>(accountTreeSchema);

export async function listAccounts(): Promise<Result<Model.Account[], Model.Problem>> {
    const response = await fetch('/api/accounts?embed=currency');
    return parseListResponse(response, accountListParse, 'accounts');
}

export async function accountsTree(): Promise<Result<Record<string, Model.AccountTreeNode>, Model.Problem>> {
    const response = await fetch('/api/accounts/tree?embed=currency,category');
    return parseResponse(response, accountTreeParse);
}

export async function getAccountStatus(account: Model.Account): Promise<Result<Model.AccountStatus, Model.Problem>> {
    const url = `/api/accounts/${account.id}/status`;
    const response = await fetch(url);
    return parseResponse(response, accountStatusParse);
}

export async function saveAccount(account: Model.EditedAccount): Promise<Result<Model.Account, Model.Problem>> {
    let url = '/api/accounts';
    let method = 'POST';
    if (account.id !== undefined && account.id >= 0) {
        url = `/api/accounts/${account.id}`;
        method = 'PUT';
    }

    const response = await fetch(url, updateRequestParameters(method, account));
    return parseResponse(response, accountParse);
}

export async function deleteAccount(id: number): Promise<Option<Model.Problem>> {
    const url = `/api/accounts/${id}`;
    const method = 'DELETE';
    const response = await fetch(url, updateRequestParameters(method));
    if (response.status < 400) {
        const responseJson = await response.text();
        return new Some(parseError(response, responseJson));
    }
    return None;
}
