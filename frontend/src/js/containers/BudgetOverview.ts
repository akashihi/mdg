import type { ResolveThunks } from 'react-redux';
import { connect } from 'react-redux';

import BudgetOverviewPanel from '../components/budget/BudgetOverviewPanel';
import { loadCurrentBudget } from '../actions/BudgetActions';
import type { Budget } from '../api/models/Budget';
import type { RootState } from '../reducers/rootReducer';

export interface BudgetOverviewState {
    budget?: Budget;
}

const mapStateToProps = (state: RootState): BudgetOverviewState => {
    return {
        budget: state.budget.currentBudget,
    };
};

const mapDispatchToProps = { loadCurrentBudget };

export type BudgetOverviewProps = BudgetOverviewState & ResolveThunks<typeof mapDispatchToProps>;

export default connect(mapStateToProps, mapDispatchToProps)(BudgetOverviewPanel);
