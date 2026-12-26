import type { Result, Option } from 'ts-results';
import { Some, None } from 'ts-results';
import type * as Model from './model';
import { parseError, parsePageableResponse, parseResponse, updateRequestParameters } from './base';
import type { JTDSchemaType } from 'ajv/dist/jtd';
import Ajv from 'ajv/dist/jtd';
import { type AccountDefinitions, accountDefinitions } from './Accounts';
import jQuery from 'jquery';

const ajv = new Ajv();

type BudgetDefinitions = AccountDefinitions & {
    budgetPair: Model.BudgetPair;
    budgetState: Model.BudgetState;
    budget: Model.Budget;
};

type BudgetEntryDefinitions = AccountDefinitions & {
    budgetEntry: Model.BudgetEntry;
};

type BudgetEntryTreeDefinitions = BudgetEntryDefinitions & {
    budgetEntryTreeNode: Model.BudgetEntryTreeNode;
};

const budgetPairDefinition = {
    properties: {
        actual: { type: 'float32' },
        expected: { type: 'float32' },
    },
} satisfies JTDSchemaType<Model.BudgetPair, BudgetDefinitions>;

const budgetStateDefinition = {
    properties: {
        income: { ref: 'budgetPair' },
        expense: { ref: 'budgetPair' },
        allowed: { ref: 'budgetPair' },
    },
} satisfies JTDSchemaType<Model.BudgetState, BudgetDefinitions>;

const budgetDefinition = {
    properties: {
        id: { type: 'uint32' },
        term_beginning: { type: 'string' },
        term_end: { type: 'string' },
        state: { ref: 'budgetState' },
        incoming_amount: { type: 'float32' },
        outgoing_amount: { ref: 'budgetPair' },
    },
} satisfies JTDSchemaType<Model.Budget, BudgetDefinitions>;

const budgetEntryDefinition = {
    properties: {
        id: { type: 'uint32' },
        account_id: { type: 'uint32' },
        distribution: { enum: ['SINGLE', 'EVEN', 'PRORATED'] },
        expected_amount: { type: 'float32' },
        actual_amount: { type: 'float32' },
        allowed_spendings: { type: 'float32' },
        spending_percent: { type: 'float32' },
    },
    optionalProperties: {
        dt: { type: 'string' },
        account: { ref: 'account' },
        category_id: { type: 'uint32' },
        category: { ref: 'category' },
    },
} satisfies JTDSchemaType<Model.BudgetEntry, BudgetEntryDefinitions>;

const budgetEntryTreeNodeDefinition = {
    properties: {
        expected_amount: { type: 'float32' },
        actual_amount: { type: 'float32' },
        allowed_spendings: { type: 'float32' },
        spending_percent: { type: 'float32' },
        entries: { elements: { ref: 'budgetEntry' } },
        categories: { elements: { ref: 'budgetEntryTreeNode' } },
    },
    optionalProperties: {
        id: { type: 'uint32' },
        name: { type: 'string' },
    },
} satisfies JTDSchemaType<Model.BudgetEntryTreeNode, BudgetEntryTreeDefinitions>;

const shortBudgetDefinition = {
    properties: {
        id: { type: 'uint32' },
        term_beginning: { type: 'string' },
        term_end: { type: 'string' },
    },
} satisfies JTDSchemaType<Model.ShortBudget>;

const budgetSchema: JTDSchemaType<Model.Budget, BudgetDefinitions> = {
    definitions: {
        ...accountDefinitions,
        budgetPair: budgetPairDefinition,
        budgetState: budgetStateDefinition,
        budget: budgetDefinition,
    },
    ref: 'budget',
};

const budgetEntryDefinitions = { ...accountDefinitions, budgetEntry: budgetEntryDefinition };

const budgetEntrySchema: JTDSchemaType<Model.BudgetEntry, BudgetEntryDefinitions> = {
    definitions: budgetEntryDefinitions,
    ref: 'budgetEntry',
};

const shortBudgetSchema: JTDSchemaType<Model.ShortBudget, { budget: Model.ShortBudget }> = {
    definitions: {
        budget: shortBudgetDefinition,
    },
    ref: 'budget',
};

const shortBudgetListSchema: JTDSchemaType<Model.BudgetList, { budget: Model.ShortBudget }> = {
    definitions: {
        budget: shortBudgetDefinition,
    },
    properties: {
        budgets: { elements: { ref: 'budget' } },
        self: { type: 'string' },
        first: { type: 'string' },
        next: { type: 'string' },
        left: { type: 'uint32' },
    },
};

const budgetEntryTreeSchema: JTDSchemaType<Model.BudgetEntryTree, BudgetEntryTreeDefinitions> = {
    definitions: {
        ...budgetEntryDefinitions,
        budgetEntryTreeNode: budgetEntryTreeNodeDefinition,
    },
    properties: {
        income: { ref: 'budgetEntryTreeNode' },
        expense: { ref: 'budgetEntryTreeNode' },
    },
};

const budgetParse = ajv.compileParser<Model.Budget>(budgetSchema);
const budgetEntryParse = ajv.compileParser<Model.BudgetEntry>(budgetEntrySchema);
const shortBudgetParse = ajv.compileParser<Model.ShortBudget>(shortBudgetSchema);
const shortBudgetListParse = ajv.compileParser<Model.BudgetList>(shortBudgetListSchema);
const budgetEntryTreeParse = ajv.compileParser<Model.BudgetEntryTree>(budgetEntryTreeSchema);

export async function listBudgets(limit: number): Promise<Result<Model.BudgetList, Model.Problem>> {
    const queryParams = jQuery.param({ limit: limit });
    const response = await fetch(`/api/budgets?${queryParams}`);
    return parsePageableResponse(response, shortBudgetListParse);
}

export async function loadBudgets(cursor: string): Promise<Result<Model.BudgetList, Model.Problem>> {
    const queryParams = jQuery.param({ cursor: cursor });
    const response = await fetch(`/api/budgets?${queryParams}`);
    return parsePageableResponse(response, shortBudgetListParse);
}

export async function loadBudget(id: number): Promise<Result<Model.Budget, Model.Problem>> {
    const url = `/api/budgets/${id}`;
    const response = await fetch(url);
    return parseResponse(response, budgetParse);
}

export async function loadCurrentBudget(): Promise<Result<Model.Budget, Model.Problem>> {
    const response = await fetch('/api/budgets/current');
    return parseResponse(response, budgetParse);
}

export async function saveBudget(budget: Model.ShortBudget): Promise<Result<Model.ShortBudget, Model.Problem>> {
    let url = '/api/budgets';
    let method = 'POST';
    if (budget.id !== undefined && budget.id >= 0) {
        url = `/api/budgets/${budget.id}`;
        method = 'PUT';
    }

    const response = await fetch(url, updateRequestParameters(method, budget));
    return parseResponse(response, shortBudgetParse);
}

export async function saveBudgetEntry(
    entry: Model.BudgetEntry,
    budget_id: number
): Promise<Result<Model.BudgetEntry, Model.Problem>> {
    const url = `/api/budgets/${budget_id}/entries/${entry.id}`;
    const response = await fetch(url, updateRequestParameters('PUT', entry));

    return parseResponse(response, budgetEntryParse);
}

export async function copyBudget(
    sourceBudget: number,
    targetBudget: number,
    overwrite: boolean
): Promise<Option<Model.Problem>> {
    const copyMode = overwrite ? 'overwrite' : 'preserve';
    const url = `/api/budgets/${targetBudget}/entries/copy/${copyMode}/${sourceBudget}`;
    const method = 'PUT';
    const response = await fetch(url, updateRequestParameters(method));
    if (response.status < 400) {
        const responseJson = await response.text();
        return new Some(parseError(response, responseJson));
    }
    return None;
}

export async function deleteBudget(id: number): Promise<Option<Model.Problem>> {
    const url = `/api/budgets/${id}`;
    const method = 'DELETE';
    const response = await fetch(url, updateRequestParameters(method));
    if (response.status < 400) {
        const responseJson = await response.text();
        return new Some(parseError(response, responseJson));
    }
    return None;
}

export async function loadBudgetEntries(
    budget_id: number,
    filter: string
): Promise<Result<Model.BudgetEntryTree, Model.Problem>> {
    const url = `/api/budgets/${budget_id}/entries/tree?embed=category,account,currency&filter=${filter}`;
    const response = await fetch(url);
    return parseResponse(response, budgetEntryTreeParse);
}
