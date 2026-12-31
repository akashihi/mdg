import type { RootState } from '../reducers/rootReducer';
import type * as Model from '../api/model';
import type { SettingState } from '../reducers/SettingReducer';
import type { Account } from '../api/models/Account';
import type { Transaction } from '../api/models/Transaction';
import type { BudgetState } from '../reducers/BudgetReducer';
import type { OverviewSetting } from '../api/model';

// Transaction
export const getLastTransactions = (state: RootState): Transaction[] => state.transaction.lastTransactionList;

// Accounts
export const getAccounts = (state: RootState): Account[] => state.account.accountList;

// Budget
export const getBudgets = (state: RootState): BudgetState => state.budget;

// Currency
export const getCurrencies = (state: RootState): Model.Currency[] => state.currency.currencies;

// Rate
export const getRates = (state: RootState): Model.Rate[] => state.rate.rateList;

// Settings
export const getSettings = (state: RootState): SettingState => state.setting;

export const getOverviewPageSetting = (state: RootState): OverviewSetting => state.setting.overview;
