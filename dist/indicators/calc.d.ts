/**
 * Pure calculation helpers shared by the Tier-1 indicator descriptors
 * (`@sstock/charts/indicators`). Every function returns an array the same
 * length as its input, with `NaN` in warmup slots: the line renderer breaks
 * across non-finite points and autoscale skips them, so a warmup gap draws as
 * nothing rather than as a spike to zero.
 *
 * `ema`, `rsi`, `atr`, `trueRange`, and `supertrend` are NOT re-implemented
 * here: they ship in the base bundle and the tier imports them from it.
 *
 * For helpers accepting missing-value options, omitted options use each
 * helper's documented default. Supplied options treat NaN and infinities as
 * missing. An empty options object selects chronological propagation.
 *
 * Varying window lengths must align with the source. Each bar uses its own
 * positive safe-integer length; NaN lengths produce gaps without discarding
 * source history. Other invalid numeric lengths throw RangeError, malformed
 * elements throw TypeError, and unequal array lengths throw RangeError.
 * Array lengths default to chronological propagation. With `skip`, changed
 * lengths reevaluate finite history even on missing source bars. These paths
 * use O(n + sum of evaluated window lengths) time and O(n) working storage.
 */
import { type NumericalWindowOptions } from './statistics.js';
/**
 * Nonnegative integer weights allow division after a compensated sum. Exported
 * for the tier's resumable kernels (./steppers), not from the tier entry.
 */
export declare function finiteAverage(values: readonly number[], weights?: readonly number[]): number;
/**
 * Simple moving average. Valid scalar windows without options sum oldest first
 * afresh, then divide once. Missing or overflowing sums produce NaN and recover
 * when they expire. This uses O(n * period) time and O(1) extra working storage.
 * Unsupported scalar periods retain their historical behavior.
 * Supplied `skip` collects period finite observations and holds across gaps;
 * `propagate` (also the default for {}) requires a complete chronological
 * window. Warmup is NaN. Option-path periods must be positive safe integers;
 * invalid periods throw RangeError and malformed options throw TypeError.
 */
export declare function sma(values: readonly number[], period: number, options?: NumericalWindowOptions): number[];
/** Bar-aligned lengths use each current window; NaN lengths give gaps. Arrays default to propagation. */
export declare function sma(values: readonly number[], period: number | readonly number[], options?: NumericalWindowOptions): number[];
/**
 * Linearly weighted average, newest observation carrying weight period.
 * Valid scalar defaults sum weighted terms oldest first and omit nonfinite
 * results. Supplied `skip` weights period
 * finite observations and holds across gaps; `propagate` requires a full
 * chronological window. Warmup is NaN. The option path validates a positive
 * safe-integer period and a missing policy, throwing RangeError or TypeError.
 */
export declare function wma(values: readonly number[], period: number, options?: NumericalWindowOptions): number[];
/** Bar-aligned lengths weight the newest selected observation most; NaN lengths give gaps. */
export declare function wma(values: readonly number[], period: number | readonly number[], options?: NumericalWindowOptions): number[];
/**
 * Wilder's smoothing (RMA): seed from the first complete finite window,
 * then `(prev * (period - 1) + v) / period`. Valid scalar defaults retry
 * nonfinite seeds, leave a gap for missing inputs and retain seeded state.
 * Running overflow is unavailable without restarting. Supplied `skip` seeds from period
 * finite observations and holds state across gaps. `propagate` clears state on
 * a missing input and reseeds after period consecutive finite observations.
 * Warmup is NaN. The option path requires a positive safe-integer period and
 * valid policy, throwing RangeError or TypeError respectively.
 */
export declare function rma(values: readonly number[], period: number, options?: NumericalWindowOptions): number[];
/**
 * Population standard deviation. Valid scalar defaults accumulate squared
 * deviations oldest first and omit nonfinite results.
 * Supplied `skip` uses period finite observations and holds across gaps;
 * `propagate` requires a full chronological window. Ties retain multiplicity;
 * warmup is NaN. Invalid option-path periods throw RangeError, malformed
 * options TypeError. A period must be a positive safe integer.
 */
export declare function stdev(values: readonly number[], period: number, options?: NumericalWindowOptions): number[];
/** Bar-aligned lengths select the current population; NaN lengths give gaps. Arrays default to propagation. */
export declare function stdev(values: readonly number[], period: number | readonly number[], options?: NumericalWindowOptions): number[];
/**
 * Rolling maximum. Omitted options preserve legacy warmup and gap behavior.
 * Supplied `skip` searches period finite observations and holds across gaps;
 * `propagate` requires period chronological finite bars. Insufficient or
 * all-missing history is NaN. Invalid option-path periods throw RangeError;
 * malformed policies throw TypeError. Periods must be positive safe integers.
 */
export declare function highest(values: readonly number[], period: number, options?: NumericalWindowOptions): number[];
/** Bar-aligned lengths select the current maximum window; NaN lengths give gaps. */
export declare function highest(values: readonly number[], period: number | readonly number[], options?: NumericalWindowOptions): number[];
/**
 * Rolling minimum. Omitted options preserve legacy warmup and gap behavior.
 * Supplied `skip` searches period finite observations and holds across gaps;
 * `propagate` requires period chronological finite bars. Insufficient or
 * all-missing history is NaN. Invalid option-path periods throw RangeError;
 * malformed policies throw TypeError. Periods must be positive safe integers.
 */
export declare function lowest(values: readonly number[], period: number, options?: NumericalWindowOptions): number[];
/** Bar-aligned lengths select the current minimum window; NaN lengths give gaps. */
export declare function lowest(values: readonly number[], period: number | readonly number[], options?: NumericalWindowOptions): number[];
/** NaN to null, so a warmup slot serialises as an explicit gap. */
export declare function nulls(values: readonly number[]): (number | null)[];
/**
 * EMA seeded with an SMA, then smoothed with alpha=2/(period+1). Valid scalar
 * defaults seed from the first complete finite window, retry nonfinite seeds,
 * and emit gaps for missing inputs while retaining seeded state. A nonfinite
 * running update stays committed, without restarting. Supplied
 * `skip` seeds from period finite observations and holds state across gaps.
 * `propagate` clears state on any missing input and reseeds with period
 * consecutive finite observations. Warmup is NaN. Invalid option-path
 * periods throw RangeError; malformed options throw TypeError. Periods must
 * be positive safe integers.
 */
export declare function smaSeededEma(values: readonly number[], period: number, options?: NumericalWindowOptions): number[];
/** the reference `change(src, n)`: `src - src[n]`. NaN for the first `n` bars. */
export declare function change(values: readonly number[], n?: number): number[];
/** the reference `roc`: `100 * (src - src[n]) / src[n]`. NaN for the first `n` bars. */
export declare function roc(values: readonly number[], n: number): number[];
/**
 * Mean absolute deviation from the average. Valid scalar defaults accumulate
 * deviations oldest first and omit nonfinite results.
 * Supplied `skip` uses period finite observations and holds across
 * gaps; `propagate` requires a full chronological window. Ties retain their
 * multiplicity and warmup is NaN. Invalid option-path periods throw RangeError,
 * malformed options TypeError. Periods must be positive safe integers.
 */
export declare function dev(values: readonly number[], period: number, options?: NumericalWindowOptions): number[];
/** Bar-aligned lengths select the current deviation window; NaN lengths give gaps. */
export declare function dev(values: readonly number[], period: number | readonly number[], options?: NumericalWindowOptions): number[];
/**
 * Percentage of period previous values less than or equal to the current
 * subject, excluding the subject itself. Omitted options preserve legacy
 * behavior. Supplied `skip` collects previous finite observations; `propagate`
 * requires a full previous chronological window. A missing subject or
 * insufficient history produces NaN under either policy. Equality counts.
 * Invalid option-path periods throw RangeError; malformed policies throw
 * TypeError. Periods must be positive safe integers.
 */
export declare function percentRank(values: readonly number[], period: number, options?: NumericalWindowOptions): number[];
/** Bar-aligned lengths count previous observations. A missing current subject or length gives NaN. */
export declare function percentRank(values: readonly number[], period: number | readonly number[], options?: NumericalWindowOptions): number[];
/**
 * the reference `alma`: Gaussian-weighted MA, `offset` 0..1 and `sigma` > 0. A period
 * that is not a whole number of 1 or more gives NaN throughout.
 */
export declare function alma(values: readonly number[], period: number, offset: number, sigma: number): number[];
/** the reference `vwma`: `sma(src * volume, len) / sma(volume, len)`. */
export declare function vwma(values: readonly number[], volumes: readonly number[], period: number): number[];
/**
 * Highest-value bar offset, zero for current and negative into history; ties
 * choose the latest bar. Omitted options preserve legacy behavior. Supplied
 * `skip` searches period finite observations and retains original bar indices,
 * so an offset can extend beyond period-1 and ages across missing current bars.
 * `propagate` requires period chronological finite bars. Warmup and all-missing
 * history are NaN. Invalid option-path periods throw RangeError; malformed
 * policies throw TypeError. Periods must be positive safe integers.
 */
export declare function highestBars(values: readonly number[], period: number, options?: NumericalWindowOptions): number[];
/** Bar-aligned lengths retain original offsets and latest ties; NaN lengths give gaps. */
export declare function highestBars(values: readonly number[], period: number | readonly number[], options?: NumericalWindowOptions): number[];
/**
 * Lowest-value bar offset, zero for current and negative into history; ties
 * choose the latest bar. Omitted options preserve legacy behavior. Supplied
 * `skip` searches period finite observations using their original indices;
 * offsets age across gaps. `propagate` requires a full chronological window.
 * Warmup and all-missing history are NaN. Invalid option-path periods throw
 * RangeError; malformed policies throw TypeError. Periods must be positive
 * safe integers.
 */
export declare function lowestBars(values: readonly number[], period: number, options?: NumericalWindowOptions): number[];
/** Bar-aligned lengths retain original offsets and latest ties; NaN lengths give gaps. */
export declare function lowestBars(values: readonly number[], period: number | readonly number[], options?: NumericalWindowOptions): number[];
/**
 * Fresh oldest-first sum over each complete finite window; NaN on warmup or
 * overflow. Missing values expire with the window. Valid integer periods use
 * O(n * period) time and O(1) extra working storage, excluding the result.
 * Unsupported scalar periods retain their historical behavior.
 */
export declare function rollingSum(values: readonly number[], period: number): number[];
/** the reference `cum`: running total from the first bar. Non-finite terms count as 0. */
export declare function cumulative(values: readonly number[]): number[];
/**
 * the reference `linreg`: the least-squares regression line fitted over the last
 * `period` values, evaluated `offset` bars back from its right-hand end.
 *
 * x runs 0 (oldest bar in the window) to period-1 (current bar), so the value
 * at the current bar is `intercept + slope * (period - 1)`. A positive `offset`
 * steps back down that line, which is how LSMA's offset input shifts the plot
 * without recomputing the fit.
 */
export declare function linreg(values: readonly number[], period: number, offset?: number): number[];
/** the reference `swma`: the fixed 4-bar symmetrically weighted average, 1/2/2/1 over 6. */
export declare function swma(values: readonly number[]): number[];
/**
 * the reference `stoch(source, high, low, length)`. Note the three series are
 * independent: Stochastic RSI passes the RSI in for all three, which is why
 * this cannot just take bars.
 */
export declare function stoch(source: readonly number[], high: readonly number[], low: readonly number[], period: number): number[];
/**
 * the reference `percentile_nearest_rank`. The nearest-rank method returns an
 * actual member of the window rather than interpolating between two, so a
 * 50th percentile over an even-length window is the upper of the two middles,
 * not their mean. That difference is visible on Median's default length of 3.
 * A percentage above 100, or NaN, has no reading.
 */
export declare function percentileNearestRank(values: readonly number[], period: number, percentage: number): number[];
/**
 * the reference `correlation`: population Pearson correlation of two series over
 * `period`. Each window takes two passes, oldest first: both means are finished
 * before any deviation is formed, then
 * `(cross / period) / (sqrt(squaresA / period) * sqrt(squaresB / period))`.
 * A window with a missing value or an overflowing step is NaN, and so is one
 * whose deviations are all exactly zero, such as three bars of 5. A flat window
 * whose mean is inexact is not caught by that: three bars of 0.1 average to
 * slightly more than 0.1, the deviations are a few units in the last place, and
 * the window reads what that arithmetic gives, as the reference does. Against a
 * bar index that is exactly 0; against another series it is within rounding of
 * 0. A period that is not a whole number above 1 gives NaN throughout, as it
 * did before.
 */
export declare function correlation(a: readonly number[], b: readonly number[], period: number): number[];
/**
 * the reference `cci`: `(src - sma) / (0.015 * dev)`, where `dev` is the mean absolute deviation.
 * A flat window (a deviation of exactly 0) has no reading here. The built-in
 * CCI study prints 0 on such a window instead, so a study ported onto this
 * function shows a gap where the built-in shows 0.
 */
export declare function cci(values: readonly number[], period: number): number[];
/**
 * Residual spread of `values` about the least squares line fitted to the last
 * `period` of them: `sqrt((Syy - Sxy^2 / Sxx) / (period - 2))`. The divisor is
 * `period - 2`, not `period` or `period - 1`, because the fitted slope and
 * intercept each consume a degree of freedom, and that is what makes this a
 * standard *error* rather than a standard deviation. x runs 1 to `period` over
 * the window, oldest last, but only its spacing reaches the answer. `period` is
 * a whole number; below 3 there is no reading.
 */
export declare function standardError(values: readonly number[], period: number): number[];
/**
 * Money Flow Index from per-bar positive and negative flows, first reading at
 * index `period`: each window sums its flows afresh, a window holding a
 * missing flow or overflowing has no reading, and a window with no negative
 * flow pins at 100. How a bar's flows are formed stays with each study.
 */
export declare function mfiFromFlows(positive: readonly number[], negative: readonly number[], period: number): number[];
/**
 * the reference `pivothigh` / `pivotlow`. A pivot is confirmed `right` bars
 * after it happens, so the answer lands on the confirming bar and refers to the
 * value `right` bars back. Comparisons are strict on both sides, so a tie is
 * not a pivot.
 */
export declare function pivotHigh(values: readonly number[], left: number, right: number): number[];
/**
 * Array widths align with the source and are read on the confirmation bar.
 * NaN array elements give gaps; scalar companions and other array elements
 * must be nonnegative safe integers. Mismatched array lengths throw RangeError.
 * Zero widths are valid. Finite neighbors and strict comparisons are required.
 * Results stay on confirmation bars, including repeated confirmations of one
 * candidate. Invalid numbers throw RangeError; malformed elements TypeError.
 */
export declare function pivotHigh(values: readonly number[], left: number | readonly number[], right: number | readonly number[]): number[];
export declare function pivotLow(values: readonly number[], left: number, right: number): number[];
/**
 * Array widths follow pivotHigh's validation and confirmation placement, with
 * strictly lower candidates. Missing widths or neighbors give NaN. Both widths
 * are read from the current confirmation bar, even if the candidate repeats.
 */
export declare function pivotLow(values: readonly number[], left: number | readonly number[], right: number | readonly number[]): number[];
/** the reference `barssince`: bars elapsed since `cond` was last true, NaN before the first. */
export declare function barsSince(cond: readonly boolean[]): number[];
/**
 * the reference `valuewhen(cond, source, occurrence)`: the value of `source` the
 * n-th most recent time `cond` was true, counting the current bar. Occurrence 0
 * is the latest. An occurrence that is not a whole number of 0 or more gives
 * NaN throughout, and so does a hit past the end of a shorter `source`.
 */
export declare function valueWhen(cond: readonly boolean[], source: readonly number[], occurrence: number): number[];
