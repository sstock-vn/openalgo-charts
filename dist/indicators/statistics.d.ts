/**
 * Array-based statistics with explicit observation windows. Results keep the
 * input length and never mutate inputs. NaN and infinities are missing values.
 * Numeric warmup and undefined statistics are NaN; boolean warmup is false.
 */
/** Missing-value policy shared by numerical statistics and predicates. */
export interface NumericalWindowOptions {
    /**
     * `propagate` (default) uses chronological windows and rejects missing terms.
     * `skip` uses finite observations, preserving their original order. Rolling
     * numeric results hold across missing bars once the window is full.
     * Predicates require a finite current observation and otherwise return false.
     */
    missing?: 'propagate' | 'skip';
}
/** Estimator choice for {@link rollingVariance}. */
export interface RollingVarianceOptions extends NumericalWindowOptions {
    /** Divide by period-1 for a sample, or period for the default population. */
    sample?: boolean;
}
/**
 * The one check for a window period and a `NumericalWindowOptions`, shared by
 * these statistics and the option path of ./calc, so one mistake gets one
 * error whichever family it reaches: RangeError for a period that is not a
 * positive safe integer (`undefined` when the helper takes none), TypeError
 * for options that are not an object or name another policy.
 */
export declare function windowPolicy(period: number | undefined, options: NumericalWindowOptions): 'propagate' | 'skip';
/**
 * Rolling median, averaging the middle pair for even periods. Uses a full
 * period including the current bar, with NaN until ready. Missing values
 * propagate by default; `skip` collects period finite observations and holds
 * across gaps. Equal values retain their multiplicity. Invalid periods throw
 * RangeError; an unknown missing policy throws TypeError.
 */
export declare function rollingMedian(values: readonly number[], period: number, options?: NumericalWindowOptions): number[];
/**
 * Most frequent value in a full period ending at the current bar; equal
 * frequencies choose the smallest value. Warmup is NaN. Missing values
 * propagate by default; `skip` collects period finite observations and holds
 * across gaps. Invalid periods throw RangeError; unknown policies TypeError.
 */
export declare function rollingMode(values: readonly number[], period: number, options?: NumericalWindowOptions): number[];
/**
 * Variance of a full period ending at the current bar. Population is the
 * default; `sample` divides by period-1 and gives NaN for period one. Ties are
 * repeated observations. Warmup is NaN. Missing values propagate by default;
 * `skip` collects period finite observations and holds across gaps. Invalid
 * periods throw RangeError; invalid policy or sample options throw TypeError.
 * A variance beyond the finite number range is Infinity.
 */
export declare function rollingVariance(values: readonly number[], period: number, options?: RollingVarianceOptions): number[];
/**
 * Maximum minus minimum in a full period ending at the current bar. Repeated
 * extremes do not change the result. Warmup is NaN. Missing values propagate
 * by default; `skip` collects period finite observations and holds across gaps.
 * Invalid periods throw RangeError; unknown missing policies throw TypeError.
 */
export declare function rollingRange(values: readonly number[], period: number, options?: NumericalWindowOptions): number[];
/**
 * Sorted-window percentile at zero-based rank (period-1)*percentage/100,
 * interpolating its adjacent values. Ties retain multiplicity; endpoints are
 * the minimum and maximum. A full period includes the current bar; warmup is
 * NaN. Missing values propagate by default; `skip` collects finite observations
 * and holds across gaps. Invalid periods or percentages outside 0..100 throw
 * RangeError; unknown missing policies throw TypeError.
 */
export declare function percentileLinear(values: readonly number[], period: number, percentage: number, options?: NumericalWindowOptions): number[];
/**
 * Spearman correlation of value ranks with chronological order, times 100.
 * Tied values receive their average rank. A constant or one-value window is
 * NaN, as is warmup before a full period including the current bar. Missing
 * values propagate by default; `skip` ranks the last period finite observations
 * and holds across gaps. Invalid periods throw RangeError; unknown policies
 * throw TypeError.
 */
export declare function rankCorrelation(values: readonly number[], period: number, options?: NumericalWindowOptions): number[];
/**
 * Negative weighted sum divided by the ordinary sum over a full period,
 * assigning weight one to the newest value and period to the oldest. Equal
 * values remain separate observations. A zero compensated ordinary sum and
 * warmup are NaN; a nonzero sum is never discarded using an epsilon cutoff.
 * Ratios beyond the finite number range yield signed Infinity.
 * Missing values propagate by default; `skip` weights the last period finite
 * observations and holds across gaps. Invalid periods throw RangeError;
 * unknown missing policies throw TypeError.
 */
export declare function centerOfGravity(values: readonly number[], period: number, options?: NumericalWindowOptions): number[];
/**
 * Minimum from the first bar through the current bar; equal minima retain the
 * existing value. There is no fixed warmup. Default `propagate` makes the
 * entire remaining history NaN after any missing term. `skip` holds the last
 * finite minimum, with NaN before the first finite term. Unknown policies
 * throw TypeError; empty input returns an empty array.
 */
export declare function runningMin(values: readonly number[], options?: NumericalWindowOptions): number[];
/**
 * Maximum from the first bar through the current bar; equal maxima retain the
 * existing value. There is no fixed warmup. Default `propagate` makes the
 * remaining history NaN after any missing term. `skip` holds the last finite
 * maximum, with NaN before the first finite term. Unknown policies throw
 * TypeError; empty input returns an empty array.
 */
export declare function runningMax(values: readonly number[], options?: NumericalWindowOptions): number[];
/**
 * Current a>b after previous a<=b. Current equality is false; prior equality
 * qualifies. Default `propagate` requires finite pairs on adjacent bars;
 * `skip` compares with the most recent jointly finite pair. Missing current
 * pairs and the first pair return false. Unequal array lengths throw
 * RangeError; unknown missing policies throw TypeError.
 */
export declare function crossesAbove(a: readonly number[], b: readonly number[], options?: NumericalWindowOptions): boolean[];
/**
 * Current a<b after previous a>=b. Current equality is false; prior equality
 * qualifies. Default `propagate` requires finite adjacent pairs; `skip` uses
 * the most recent jointly finite pair. Missing current pairs and the first
 * pair return false. Unequal lengths throw RangeError; unknown policies
 * throw TypeError.
 */
export declare function crossesBelow(a: readonly number[], b: readonly number[], options?: NumericalWindowOptions): boolean[];
/**
 * Crossing in either direction, with strict current inequality and inclusive
 * prior inequality. Default `propagate` requires finite adjacent pairs;
 * `skip` compares with the most recent jointly finite pair. Missing current
 * pairs and the first pair are false. Unequal lengths throw RangeError;
 * unknown missing policies throw TypeError.
 */
export declare function crosses(a: readonly number[], b: readonly number[], options?: NumericalWindowOptions): boolean[];
/**
 * Whether the finite current value strictly exceeds every one of period prior
 * observations, excluding the current bar. Equality fails. Default `propagate`
 * uses prior chronological bars; `skip` collects prior finite observations.
 * Missing current values, gaps in required history, and insufficient history
 * return false. Invalid periods throw RangeError; unknown policies TypeError.
 */
export declare function rising(values: readonly number[], period: number, options?: NumericalWindowOptions): boolean[];
/**
 * Whether the finite current value is strictly below every one of period prior
 * observations, excluding the current bar. Equality fails. Default `propagate`
 * uses prior chronological bars; `skip` collects prior finite observations.
 * Missing current values, gaps in required history, and insufficient history
 * return false. Invalid periods throw RangeError; unknown policies TypeError.
 */
export declare function falling(values: readonly number[], period: number, options?: NumericalWindowOptions): boolean[];
