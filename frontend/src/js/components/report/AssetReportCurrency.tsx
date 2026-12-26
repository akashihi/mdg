import type Highcharts from 'highcharts';
import type { ReportParams } from '../../api/api';

import type { ReportSeriesEntry } from '../../api/models/Report';
import AssetReportWidet from './AssetReportWidet';

// Highcharts copies the extra fields of ReportSeriesEntry to the point
type ReportPoint = Highcharts.Point & Pick<ReportSeriesEntry, 'custom'>;

export function AssetReportCurrency(props: ReportParams) {
    const options = {
        subtitle: {
            text: 'by currency',
        },
        tooltip: {
            split: true,
            formatter: function (this: Highcharts.TooltipFormatterContextObject) {
                return (this.points ?? []).map(
                    p => `${(p.point as ReportPoint).custom} ${p.series.name} (${p.y} ${props.primaryCurrencyName})`
                );
            },
        },
    };
    return (
        <AssetReportWidet
            type="assets/currency"
            params={props}
            options={options}
            primaryCurrencyName={props.primaryCurrencyName}
        />
    );
}

export default AssetReportCurrency;
