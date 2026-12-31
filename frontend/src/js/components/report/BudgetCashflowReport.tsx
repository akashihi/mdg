import { Fragment, useEffect, useRef, useState } from 'react';
import Highcharts from 'highcharts';
import HighchartsReact from 'highcharts-react-official';
import * as API from '../../api/api';
import { fitChartToParent } from '../../util/ChartUtils';
import type * as Model from '../../api/model';
import BudgetSelectorTool from '../../containers/BudgetSelectorTool';

export function BudgetCashflowReport(props: { primaryCurrencyName: string }) {
    const [chartData, setChartData] = useState<Model.BudgetCashflowReport>({
        dates: [],
        actual: { name: '', data: [], type: 'line' },
        expected: { name: '', data: [], type: 'line' },
    });
    const chartComponentRef = useRef<HighchartsReact.RefObject>(null);

    useEffect(() => {
        fitChartToParent(chartComponentRef.current);
    });

    const onBudgetSelect = (id: number | undefined) => {
        fitChartToParent(chartComponentRef.current);
        if (id != undefined && id != -1) {
            (async () => {
                const result = await API.loadBudgetCashflowReport(id);
                if (result.ok) {
                    setChartData(result.val);
                }
            })();
        }
    };

    const options = {
        title: {
            text: 'Budget cash flow',
        },
        xAxis: {
            categories: chartData.dates,
        },
        yAxis: {
            title: {
                text: props.primaryCurrencyName,
            },
        },
        plotOptions: {
            column: {
                stacking: 'normal',
                pointPadding: 0,
            },
        },
        series: [
            {
                name: 'Actual cash flow',
                type: 'area',
                data: chartData.actual.data,
            },
            {
                name: 'Expected cash flow',
                type: 'line',
                data: chartData.expected.data,
            },
        ],
    };

    return (
        <Fragment>
            <BudgetSelectorTool onChange={onBudgetSelect} />
            <HighchartsReact highcharts={Highcharts} options={options} ref={chartComponentRef} />
        </Fragment>
    );
}

export default BudgetCashflowReport;
