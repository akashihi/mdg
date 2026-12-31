import type { ResolveThunks } from 'react-redux';
import { connect } from 'react-redux';

import { selectActiveCurrencies } from '../selectors/CurrencySelector';
import SettingsEditorWidget from '../components/settings/SettingEditorWidget';
import {
    setPrimaryCurrency,
    setCloseTransactionDialog,
    setLanguage,
    reindexTransactions,
    refreshReporting,
    setOverviewWidget,
} from '../actions/SettingActions';
import type { SettingState } from '../reducers/SettingReducer';
import type { Currency } from '../api/model';
import { getSettings } from '../selectors/StateGetters';
import type { RootState } from '../reducers/rootReducer';

export interface SettingsEditorState {
    setting: SettingState;
    activeCurrencies: Currency[];
}

const mapStateToProps = (state: RootState): SettingsEditorState => {
    return {
        setting: getSettings(state),
        activeCurrencies: selectActiveCurrencies(state),
    };
};

const mapDispatchToProps = {
    setPrimaryCurrency,
    setCloseTransactionDialog,
    setLanguage,
    reindexTransactions,
    refreshReporting,
    setOverviewWidget,
};

export type SettingsEditorProps = SettingsEditorState & ResolveThunks<typeof mapDispatchToProps>;

export default connect(mapStateToProps, mapDispatchToProps)(SettingsEditorWidget);
