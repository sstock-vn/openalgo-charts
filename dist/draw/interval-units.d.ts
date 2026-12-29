import type { DrawingIntervalRange, DrawingIntervalUnits, IntervalUnit } from './types.js';
/** Every unit, shortest first; ticks have no length and sort below seconds. */
export declare const INTERVAL_UNITS: readonly IntervalUnit[];
/** The counts each unit offers in the Visibility rows: the lowest and highest, ends included. */
export declare const INTERVAL_UNIT_BOUNDS: Readonly<Record<IntervalUnit, readonly [number, number]>>;
/**
 * The length of an interval's bars in seconds, for comparison only, or null
 * when it has none: an unknown code, a blank one, or bars that close on trade
 * flow rather than on the clock.
 */
export declare function intervalLength(code: string | null | undefined): number | null;
/** The bar lengths a range spans, whichever way round it is written; a bound without a length is no limit on its side. */
export declare function rangeBounds(range: DrawingIntervalRange): readonly [lo: number, hi: number];
/** The chart interval as a unit and a count, or null when it is none (volume, unknown, blank). */
export declare function intervalUnitOf(code: string | null | undefined): {
    unit: IntervalUnit;
    count: number;
} | null;
/** Whether a units form shows a chart at `at`; no unit (a volume interval) always shows. */
export declare function unitsShow(units: DrawingIntervalUnits['units'], at: {
    unit: IntervalUnit;
    count: number;
} | null): boolean;
/** A stored units form as a fresh record, or null when it limits nothing. */
export declare function readIntervalUnits(value: unknown): DrawingIntervalUnits | null;
/**
 * A stored or requested range as a fresh record, or null when it names no
 * bound at all: an empty range limits nothing, so it is the same as none and
 * is not kept. A bound that is not a non-blank string is dropped on its own.
 */
export declare function readIntervalRange(value: unknown): DrawingIntervalRange | null;
/** A stored visibility of either form as a fresh record, or null when it limits nothing. */
export declare function readIntervalVisibility(value: unknown): DrawingIntervalRange | DrawingIntervalUnits | null;
/** A deep copy: a units form's ranges are records of their own. */
export declare function cloneIntervals<T extends DrawingIntervalRange | DrawingIntervalUnits | undefined>(value: T): T;
/**
 * A version 3 range as the units it shows: per unit the counts whose bar
 * length lies inside it, absent when every count does, `false` when none
 * does. Ticks have no length, so a range never limits them.
 */
export declare function rangeToUnits(range: DrawingIntervalRange): DrawingIntervalUnits;
/** The presets of the Visibility submenu. */
export type VisibilityPreset = 'current-and-above' | 'current-and-below' | 'current-only' | 'all';
/** The units a preset writes on a chart at `interval`; null shows the drawing everywhere (`'all'`, or no unit to measure from). */
export declare function visibilityPreset(preset: VisibilityPreset, interval: string | null | undefined): DrawingIntervalUnits | null;
