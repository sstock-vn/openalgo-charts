/**
 * Exponential moving average (ARCHITECTURE.md §8: an indicator that validates
 * the series/extensibility model). Pure; the result is plotted as a `line`
 * series, demonstrating derived data on the shared time axis.
 */
import type { Bar } from '../model/bar.js';
/** EMA over a numeric series. Seeds from the first value; k = 2/(period+1). */
export declare function ema(values: readonly number[], period: number): number[];
/**
 * EMA of bar closes as plottable bars (close = ema; O/H/L = ema), ready to feed
 * a `line` series via `series.setData(...)`.
 */
export declare function emaSeries(bars: readonly Bar[], period: number): Bar[];
