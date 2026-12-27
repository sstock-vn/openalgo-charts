/**
 * Which bars a study computes on, when its chart applies a transform
 * (`Chart.setSeriesTransform`).
 *
 * `'chart'`, the default, is the bars the chart draws: a Renko chart's bricks,
 * a Heikin Ashi chart's candles. That is what a study computed on before the
 * chart could transform, when a host fed it the elements, so a study nobody
 * sets reads what it always read. `'underlying'` is the bars the host feeds.
 * On a chart with no transform the two are the same bars.
 *
 * A study on the underlying bars still draws on the chart's elements, or its
 * points would put the host's times on the shared axis and scatter the bricks
 * (data-layer.ts). So its values are read at the source bar each element was
 * completed on, which is the value a trader could have read when that element
 * formed, and a mark it dates at a source bar moves to the element that bar
 * completed into. Heikin Ashi keeps one candle per bar at the bar's own time,
 * so there the values need no reading across at all.
 */
import type { Bar } from './bar.js';
import type { IndicatorValues } from './indicator-registry.js';
/** The bars a study computes on: the chart's (default), or the host's under a transform. */
export type IndicatorBarSource = 'chart' | 'underlying';
/** A bar source from a caller or a saved layout, or a throw naming it. */
export declare function parseIndicatorBarSource(value: unknown): IndicatorBarSource;
/** Values computed on the underlying bars, read at the source bar each drawn element was completed on. */
export declare function sampleIndicatorValues(values: IndicatorValues, sourceIndex: readonly number[]): IndicatorValues;
/**
 * The drawn time for a time a study dated on the bars it computed on. A time
 * the chart draws stands; any other moves to the element completed at or
 * after the source bar at that time, and to none, null, while that bar has
 * completed nothing yet.
 */
export declare function drawnTime(time: number, drawn: readonly Bar[], source: readonly Bar[], sourceIndex: readonly number[]): number | null;
