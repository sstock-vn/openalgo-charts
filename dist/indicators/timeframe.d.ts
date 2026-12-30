/**
 * A higher timeframe on a built-in study: a 15-minute EMA or an hourly
 * Supertrend drawn on a 1-minute chart, without changing the chart.
 *
 * `withTimeframe(descriptor)` gives a study one more input, `timeframe`, an
 * interval select whose empty default is the chart's own. Empty, the study is
 * exactly what it was: its own `calc` and its own `calcTail`, handed the same
 * arguments. Set, the chart's bars are folded to that interval by the fold
 * `securityExpression` uses, the study's `calc` runs on the folded bars, and
 * each bucket's result is read back onto the chart bars of the bucket after
 * it: a value appears once its bucket has completed, and never moves after.
 *
 * Sub-day buckets start at the session open, the way an exchange cuts its own
 * hourly bars, and the open is read from the bars in the chart's zone (see
 * `sessionOpen`). A timeframe no coarser than the chart's is the chart's own,
 * and one the chart's bars do not divide into (5m on a 3m chart) is refused
 * rather than folded into buckets of the wrong length.
 *
 * Only a calculation from the chart's bars alone folds, and only a causal one:
 * a value at a bar reads no later bar. Which built-ins opt in, and why the
 * rest do not, is in the indicators reference.
 */
import { type IndicatorDescriptor, type IndicatorSettings } from '../index.js';
/**
 * The descriptor with a `timeframe` input. The input goes after the study's
 * own ungrouped inputs, ahead of any grouped section, so a form renders it with
 * them. A descriptor that already has the key, or that brings its own data
 * through `attach`, cannot be folded and is refused.
 */
export interface TimeframeOptions {
    /** Confirmed requested observations needed before the chart window for this calculation. */
    historyBars?: (settings: Readonly<IndicatorSettings>) => number;
}
export declare function withTimeframe(descriptor: IndicatorDescriptor, options?: TimeframeOptions): IndicatorDescriptor;
