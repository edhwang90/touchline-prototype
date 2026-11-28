import Highcharts from 'highcharts';
import 'highcharts/modules/accessibility';
import 'highcharts/modules/wordcloud';
import 'highcharts/css/highcharts.css';
import { useEffect, useId, useRef } from 'react';
import { useMediaQuery } from '@/hooks';
import type { Bar, ChartForm } from '../../types/sheets.types';
import './FeedbackChart.scss';

// Thin bars, at most 24px, with a 4px round on the data end only, square at the baseline.
const MARKS = {
  maxPointWidth: 24,
  borderRadius: { radius: 4, scope: 'point', where: 'end' },
} as const;

const TIP_LABEL = '<span class="feedback-chart-tip-label">{point.key}</span><br>';

// What each form draws. Styled mode: FeedbackChart.scss maps Highcharts' colors to the theme.
const formOptions = (type: ChartForm, title: string, bars: Bar[]): Highcharts.Options => {
  if (type === 'pie') {
    return {
      // Room at the sides: Highcharts sizes slice labels a little narrower than they render, and
      // without it the outermost label loses its first letters.
      chart: { height: 300, spacingLeft: 24, spacingRight: 24 },
      // A legend for the options, and each slice's share on it (light slices need the label).
      legend: { enabled: true },
      tooltip: {
        headerFormat: TIP_LABEL,
        pointFormat: '<b>{point.y}</b> responses, {point.percentage:.0f}%',
      },
      plotOptions: {
        pie: {
          showInLegend: true,
          dataLabels: { enabled: true, format: '{point.name}: {point.percentage:.0f}%' },
        },
      },
      series: [{ type, name: title, data: bars.map((bar) => ({ name: bar.label, y: bar.count })) }],
    };
  }
  if (type === 'wordcloud') {
    return {
      chart: { height: 260 },
      legend: { enabled: false },
      tooltip: { headerFormat: TIP_LABEL, pointFormat: '<b>{point.weight}</b> responses' },
      series: [
        {
          type,
          name: title,
          // Level words read more easily, and one color: size alone carries how often.
          rotation: { from: 0, to: 0, orientations: 1 },
          colorByPoint: false,
          data: bars.map((bar) => ({ name: bar.label, weight: bar.count })),
        },
      ],
    };
  }
  return {
    chart: { height: type === 'bar' ? 48 + bars.length * 36 : 240 },
    legend: { enabled: false },
    xAxis: { categories: bars.map((bar) => bar.label), tickLength: 0 },
    yAxis: { title: { text: undefined }, allowDecimals: false, min: 0 },
    tooltip: { headerFormat: TIP_LABEL, pointFormat: '<b>{point.y}</b> responses' },
    plotOptions: { column: MARKS, bar: MARKS },
    series: [{ type, name: title, data: bars.map((bar) => bar.count) }],
  };
};

/** Props for FeedbackChart. */
export interface FeedbackChartProps {
  /** Heads the chart and its table, e.g. "Responses per day, last 30 days". */
  title: string;
  /** column: a scale or days in order. bar: options with longer names. pie: shares. wordcloud: words. */
  type: ChartForm;
  /** What each bar is, e.g. "Day", "Answer" or "Word". Heads the table's first column. */
  barLabel: string;
  bars: Bar[];
}

/**
 * One question's counts as a Highcharts chart (columns, bars, a pie or a word cloud) in the
 * theme's chart colors, with a tooltip on hover and keyboard focus, and the same numbers under
 * "Show as table".
 */
export const FeedbackChart = ({ title, type, barLabel, bars }: FeedbackChartProps) => {
  const titleId = useId();
  const plotRef = useRef<HTMLDivElement>(null);
  const reducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)');

  useEffect(() => {
    if (!plotRef.current) return;
    const form = formOptions(type, title, bars);
    const chart = Highcharts.chart(plotRef.current, {
      ...form,
      chart: { ...form.chart, type, styledMode: true, animation: !reducedMotion },
      title: { text: undefined },
      credits: { enabled: false },
      accessibility: { description: title, point: { valueSuffix: ' responses' } },
      plotOptions: { ...form.plotOptions, series: { animation: !reducedMotion } },
    });
    return () => chart.destroy();
  }, [type, title, bars, reducedMotion]);

  return (
    <figure className={`feedback-chart feedback-chart-${type}`} aria-labelledby={titleId}>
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
