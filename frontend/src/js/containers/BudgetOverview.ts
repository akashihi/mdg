import { connect } from 'react-redux';

import BudgetOverviewPanel from '../components/budget/BudgetOverviewPanel';
import { loadCurrentBudget } from '../actions/BudgetActions';
import type { Budget } from '../api/models/Budget';

export interface BudgetOverviewState {
    budget?: Budget;
}

const mapStateToProps = state => {
    return {
        budget: state.budget.currentBudget,
    };
};

const mapDispatchToProps = { loadCurrentBudget };

export type BudgetOverviewProps = BudgetOverviewState & typeof mapDispatchToProps;

export default connect(mapStateToProps, mapDispatchToProps)(BudgetOverviewPanel);
