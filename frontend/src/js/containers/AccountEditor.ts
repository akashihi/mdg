import type { ResolveThunks } from 'react-redux';
import { connect } from 'react-redux';

import AccountDialog from '../components/account/AccountDialog';
import { updateAccount, deleteAccount } from '../actions/AccountActions';
import type { Account } from '../api/models/Account';
import type { RootState } from '../reducers/rootReducer';
import type { Currency, Category } from '../api/model';
import { selectActiveCurrencies } from '../selectors/CurrencySelector';

export interface AccountEditorProps {
    account: Account;
    close: () => void;
    full: boolean;
    open: boolean;
}

export interface AccountEditorState {
    categories: Category[];
    currencies: Currency[];
    account: Account;
    full: boolean;
    open: boolean;
    close: () => void;
}

const mapStateToProps = (state: RootState, ownProps: AccountEditorProps): AccountEditorState => {
    return {
        categories: state.category.categoryList,
        currencies: selectActiveCurrencies(state),
        account: ownProps.account,
        full: ownProps.full,
        open: ownProps.open,
        close: ownProps.close,
    };
};

const mapDispatchToProps = { updateAccount, deleteAccount };

export type AccountDialogProps = AccountEditorState & ResolveThunks<typeof mapDispatchToProps>;

export default connect(mapStateToProps, mapDispatchToProps)(AccountDialog);
