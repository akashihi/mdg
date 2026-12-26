import { connect } from 'react-redux';

import AccountsPage from '../components/account/AccountsPage';
import type { Currency, Category } from '../api/model';
import type { Account, AccountTreeNode } from '../api/models/Account';
import type { RootState } from '../reducers/rootReducer';
import { selectActiveCurrencies, selectPrimaryCurrencyName } from '../selectors/CurrencySelector';
import type { AccountTotals } from '../selectors/AccountSelector';
import { selectAccountTotals, selectAssetAccount } from '../selectors/AccountSelector';
import { selectPrimaryCurrencyId } from '../selectors/SettingsSelector';

export interface AccountsPageProps {
    activeCurrencies: Currency[];
    categories: Category[];
    totals: AccountTotals;
    assetAccounts: Account[];
    assetAccountsTree: AccountTreeNode;
    incomeAccountsTree: AccountTreeNode;
    expenseAccountsTree: AccountTreeNode;
    available: boolean;
    primaryCurrencyName: string;
    primaryCurrencyId: number;
}

const mapStateToProps = (state: RootState): AccountsPageProps => {
    return {
        activeCurrencies: selectActiveCurrencies(state),
        categories: state.category.categoryList,
        totals: selectAccountTotals(state),
        assetAccounts: selectAssetAccount(state),
        assetAccountsTree: state.account.assetTree,
        incomeAccountsTree: state.account.incomeTree,
        expenseAccountsTree: state.account.expenseTree,
        available: state.account.available,
        primaryCurrencyName: selectPrimaryCurrencyName(state),
        primaryCurrencyId: selectPrimaryCurrencyId(state),
    };
};

export default connect(mapStateToProps)(AccountsPage);
