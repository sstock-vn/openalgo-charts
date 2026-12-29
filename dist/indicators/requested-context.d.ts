import { type Bar, type IndicatorValues, type RequestedBarsSnapshot } from '../index.js';
export type { RequestedBarsSnapshot } from '../index.js';
/**
 * A pure, causal calculation with one value per requested bar in each named
 * column. Output at index i may depend only on input through i. Helpers cannot
 * prove callback causality. Inputs are copied and frozen, including each bar.
 */
export type RequestedExpression = (bars: readonly Readonly<Bar>[]) => IndicatorValues;
export interface RequestedAlignmentOptions {
    /**
     * carry retains the latest eligible row, including null values. missing emits
     * only when the selected row changes; the first target is an initial reading.
     */
    gaps?: 'carry' | 'missing' | undefined;
}
/** Opening-time membership is [start, end); availability may equal end. */
export interface RequestedTimeWindow {
    start: number;
    end: number;
}
export interface RequestedIntrabarOptions {
    /** Inclusive UTC availability cutoff in addition to each window's end. */
    asOf?: number;
}
/** Arrays retain requested row order, including missing expression values. */
export interface RequestedIntrabarValues {
    times: number[][];
    values: Record<string, (number | null)[][]>;
}
/**
 * Calculate once on the whole requested history, then align to finite, strictly
 * increasing UTC evaluation times. The confirmed prefix ends at the first
 * unconfirmed bar or unknown availability; that bar and all later bars remain
 * in expression input but cannot emit. Availability is the cumulative maximum
 * across each prefix. Simultaneously available rows select the latest one.
 *
 * Missing/nonfinite results become null and replace older readings. An empty
 * snapshot returns {} without invoking the expression; an empty target with
 * nonempty requested history still evaluates to obtain named empty columns.
 * Invalid timestamps, metadata, options or output shapes throw IndicatorInputError.
 * Inputs are fully validated before the callback. Runtime is O((n + targets) *
 * columns), plus expression cost. No transport, aggregation or clock inference.
 */
export declare function alignRequestedExpression(targetTimes: readonly number[], snapshot: RequestedBarsSnapshot, expression: RequestedExpression, options?: RequestedAlignmentOptions): IndicatorValues;
/**
 * Calculate once across all requested observations, then group by nonoverlapping
 * ordered windows. Windows must have finite start < end; gaps are allowed.
 * An observation belongs by its opening in [start, end), and emits only when
 * its confirmed prefix is available by end and by optional finite asOf.
 * Delayed observations never move to a later window. Expression history never
 * restarts at window boundaries. Empty windows return empty arrays.
 *
 * Uses the same prefix, missing-value, validation and empty-snapshot rules as
 * alignRequestedExpression. Result times are openings, not availability times.
 * Runtime is O(n * columns + windows * columns), plus expression cost.
 */
export declare function requestedIntrabars(targetWindows: readonly RequestedTimeWindow[], snapshot: RequestedBarsSnapshot, expression: RequestedExpression, options?: RequestedIntrabarOptions): RequestedIntrabarValues;
