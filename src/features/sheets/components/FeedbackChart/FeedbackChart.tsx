import Highcharts from 'highcharts';
import 'highcharts/modules/accessibility';
import 'highcharts/css/highcharts.css';
import { useEffect, useId, useRef } from 'react';
import { useMediaQuery } from '@/hooks';
import type { Bar } from '../../types/sheets.types';
import './FeedbackChart.scss';

// Thin bars, at most 24px, with a 4px round on the data end only, square at the baseline.
const MARKS = {
  maxPointWidth: 24,
  borderRadius: { radius: 4, scope: 'point', where: 'end' },
} as const;

/** Props for FeedbackChart. */
export interface FeedbackChartProps {
  /** Heads the chart and its table, e.g. "Responses per day, last 30 days". */
  title: string;
  /** "column" for a scale or days in order, "bar" for options with longer names. */
  type: 'column' | 'bar';
  /** What each bar is, e.g. "Day" or "Answer". Heads the table's first column. */
  barLabel: string;
  bars: Bar[];
}

/**
 * One series of counts as a Highcharts chart in the theme's chart color, with a tooltip on hover
 * and keyboard focus, and the same numbers under "Show as table".
 */
export const FeedbackChart = ({ title, type, barLabel, bars }: FeedbackChartProps) => {
  const titleId = useId();
  const plotRef = useRef<HTMLDivElement>(null);
  const reducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)');

  useEffect(() => {
    if (!plotRef.current) return;
    const chart = Highcharts.chart(plotRef.current, {
      // Styled mode: FeedbackChart.scss maps Highcharts' colors to the theme's tokens.
      chart: {
        type,
        styledMode: true,
        height: type === 'bar' ? 48 + bars.length * 36 : 240,
        animation: !reducedMotion,
      },
      title: { text: undefined },
      credits: { enabled: false },
      legend: { enabled: false },
      accessibility: { description: title, point: { valueSuffix: ' responses' } },
      xAxis: { categories: bars.map((bar) => bar.label), tickLength: 0 },
      yAxis: { title: { text: undefined }, allowDecimals: false, min: 0 },
      tooltip: {
        headerFormat: '<span class="feedback-chart-tip-label">{point.key}</span><br>',
        pointFormat: '<b>{point.y}</b> responses',
      },
      plotOptions: { series: { animation: !reducedMotion }, column: MARKS, bar: MARKS },
      series: [{ type, name: title, data: bars.map((bar) => bar.count) }],
    });
    return () => chart.destroy();
  }, [type, title, bars, reducedMotion]);

  return (
    <figure className="feedback-chart" aria-labelledby={titleId}>
      <figcaption id={titleId} className="feedback-chart-title">
        {title}
      </figcaption>
      <div ref={plotRef} className="feedback-chart-plot" />
      <details className="feedback-chart-table">
        <summary className="feedback-chart-table-toggle">Show as table</summary>
        <table className="feedback-chart-table-grid">
          <thead>
            <tr>
              <th scope="col">{barLabel}</th>
              <th scope="col">Responses</th>
            </tr>
          </thead>
          <tbody>
            {bars.map((bar) => (
              <tr key={bar.label}>
                <th scope="row">{bar.label}</th>
                <td>{bar.count}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
};
