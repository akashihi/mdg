import type HighchartsReact from 'highcharts-react-official';

/** Makes a chart fill the element it is placed in. Does nothing until the chart is rendered. */
export function fitChartToParent(chartComponent: HighchartsReact.RefObject | null): void {
    const container = chartComponent?.container.current;
    if (!container) {
        return;
    }
    container.style.height = '100%';
    container.style.width = '100%';
    chartComponent.chart.reflow();
}
