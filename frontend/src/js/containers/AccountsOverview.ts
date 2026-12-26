import { connect } from 'react-redux';

import AccountsOverviewPanel from '../components/account/AccountsOverviewPanel';
import type { RootState } from '../reducers/rootReducer';
import type { Account } from '../api/models/Account';
import { selectFavoriteAccounts } from '../selectors/AccountSelector';

export interface AccountsOverviewProps {
    accounts: Account[];
}

const mapStateToProps = (state: RootState): AccountsOverviewProps => {
    return {
        accounts: selectFavoriteAccounts(state),
    };
};

export default connect(mapStateToProps)(AccountsOverviewPanel);
