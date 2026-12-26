import type { ResolveThunks } from 'react-redux';
import { connect } from 'react-redux';

import BudgetPage from '../components/budget/BudgetPage';
import { getSelectedBudget } from '../selectors/BudgetSelector';
import type { Budget } from '../api/models/Budget';
import type { RootState } from '../reducers/rootReducer';
import { reportError } from '../actions/ErrorActions';
import { loadSelectedBudget } from '../actions/BudgetActions';

export interface BudgetViewerState {
    budget?: Budget;
}

const mapStateToProps = (state: RootState): BudgetViewerState => {
    return {
        budget: getSelectedBudget(state),
    };
};

const mapDispatchToProps = { reportError, loadSelectedBudget };

export type BudgetViewerProps = BudgetViewerState & ResolveThunks<typeof mapDispatchToProps>;

export default connect(mapStateToProps, mapDispatchToProps)(BudgetPage);
