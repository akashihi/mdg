import type { ResolveThunks } from 'react-redux';
import { connect } from 'react-redux';

import AccountWidget from '../components/account/Account';
import { setFavorite, setOperational, hideAccount, revealAccount } from '../actions/AccountActions';
import type { Account } from '../api/models/Account';
import type { RootState } from '../reducers/rootReducer';

export interface AccountItemProps {
    account: Account;
    edit: (account: Account) => void;
    previewMode?: boolean;
}

export interface AccountItemState {
    account: Account;
    edit: (account: Account) => void;
    previewMode: boolean;
}

const mapStateToProps = (state: RootState, ownProps: AccountItemProps): AccountItemState => {
    return {
        account: ownProps.account,
        edit: ownProps.edit,
        previewMode: ownProps.previewMode ? ownProps.previewMode : false,
    };
};

const mapDispatchToProps = { setFavorite, setOperational, hideAccount, revealAccount };

export type AccountWidgetProps = AccountItemState & ResolveThunks<typeof mapDispatchToProps>;

export default connect(mapStateToProps, mapDispatchToProps)(AccountWidget);
