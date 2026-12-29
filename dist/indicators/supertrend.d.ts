/**
 * Supertrend: matching `openalgo.supertrend(high, low, close, period=10, multiplier=3.0)`,
 * which returns (supertrend value, direction). Direction follows the OpenAlgo
 * convention: -1 = uptrend (line is support below price), +1 = downtrend (line
 * is resistance above price). ATR uses Wilder smoothing (see ./atr).
 */
import type { Bar } from '../model/bar.js';
export interface SupertrendPoint {
    /** The Supertrend band value, or NaN during ATR warmup and on a bar with no ATR or no close. */
    value: number;
    /** -1 = uptrend (bullish), +1 = downtrend (bearish). */
    direction: -1 | 1;
}
/**
 * Supertrend value + direction per bar. Warmup bars carry value=NaN, and so does
 * a bar with no ATR or no close. Such a bar leaves the bands, the direction and
 * the last accepted close as they stood, and the next complete bar carries on
 * from them.
 */
export declare function supertrend(bars: readonly Bar[], period?: number, multiplier?: number): SupertrendPoint[];
/**
 * Supertrend as two plottable `line` series for direction coloring: `up`
 * (uptrend / support, typically green) carries the value only while direction is
 * -1; `down` (downtrend / resistance, typically red) only while +1. The inactive
 * series carries NaN, so each renders as separate segments that swap at flips
 * (the line renderer breaks across non-finite points).
 */
export declare function supertrendSeries(bars: readonly Bar[], period?: number, multiplier?: number): {
    up: Bar[];
    down: Bar[];
};
