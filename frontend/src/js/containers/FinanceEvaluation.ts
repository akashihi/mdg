import type { ResolveThunks } from 'react-redux';
import { connect } from 'react-redux';

import FinanceEvaluationPanel from '../components/report/FinanceEvaluationPanel';
import { selectPrimaryCurrencyName } from '../selectors/CurrencySelector';
import type { RootState } from '../reducers/rootReducer';
import { reportError } from '../actions/ErrorActions';

export interface FinanceEvaluationPanelState {
    primaryCurrency: string;
}

const mapStateToProps = (state: RootState): FinanceEvaluationPanelState => {
    return {
        primaryCurrency: selectPrimaryCurrencyName(state),
    };
};

const mapDispatchToProps = { reportError };

export type FinanceEvaluationPanelProps = FinanceEvaluationPanelState & ResolveThunks<typeof mapDispatchToProps>;

export default connect(mapStateToProps, mapDispatchToProps)(FinanceEvaluationPanel);
