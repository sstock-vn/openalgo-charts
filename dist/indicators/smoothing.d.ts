/**
 * Warmup-gap alignment and the "Smoothing" block, shared by the built-in
 * studies that chain one average onto another indicator's output.
 *
 * Internal to the indicator tier: `./index` does not export it, and no base
 * module imports it, so none of it reaches a chart-only build. It exists so
 * the alignment rule and the Smoothing block (its inputs, plots, band fill and
 * arithmetic) are written once. Private copies of these helpers and of the
 * block, some under other names and one written inline, sat across the study
 * modules, where one copy could be corrected and its siblings left behind.
 */
import type { IndicatorFillSpec, IndicatorInput, IndicatorPlot } from '../index.js';
import { type Settings } from './settings.js';
/**
 * Run `smooth` over the tail that begins at the series' first real value, then
 * pad the answer back to full length.
 *
 * Chaining a smoother straight onto a series that already has a warmup gap gets
 * the wrong answer: a recursive average carries one NaN forever, a windowed one
 * counts holes as bars, and a rolling extreme quietly replies from a short
 * window (`highest` skips non-finite values rather than refusing). A study
 * simply does not exist before its first value, and the smoother's window has
 * to start counting there. `start` is the tail's offset, for a smoother that
 * pairs the series with a second one (VWMA and its volumes). Later gaps stay
 * the smoother's responsibility.
 */
export declare function fromFirstValue(values: readonly number[], smooth: (tail: readonly number[], start: number) => number[]): number[];
/**
 * Align a chained SMA-seeded EMA with its input's leading warmup gap.
 * Smoothing starts at the first finite value and the result is padded back to
 * the original bar positions. `smaSeededEma` supplies finite-window seeding and
 * subsequent gap behavior; the wrapper keeps the composition's alignment explicit.
 */
export declare function emaOfGapped(values: readonly number[], period: number): number[];
/**
 * The Smoothing block's kernel switch, applied to an indicator's own output,
 * and the moving-average ribbon's, applied to a price source.
 *
 * Every branch starts at the smoothed series' first real value, because that
 * series is usually an indicator with a warmup gap. A running total that prints
 * from bar 0 (OBV) or a price source has no leading gap, so the alignment
 * passes it through untouched; for a whole length the kernels give the same
 * answer either way. 'SMA', 'SMA + Bollinger Bands' and, because a settings
 * blob can carry anything, every unknown kind take the SMA branch.
 */
export declare function smoothingMa(kind: string, values: readonly number[], volumes: readonly number[], length: number): number[];
/**
 * The Smoothing group's inputs for a study labelled `name` ('CCI' offers a
 * 'CCI-based MA'). Only the default kind and length differ between the studies
 * that offer the block.
 */
export declare function smoothingInputs(name: string, kind: string, length: number): IndicatorInput[];
/** The block's three plots: the average and the two Bollinger bands around it. */
export declare function smoothingPlots(name: string): IndicatorPlot[];
/** The shading between the two bands, absent wherever the bands are. */
export declare function smoothingFill(): IndicatorFillSpec;
/**
 * The block's columns over a study's own output, read from the settings with
 * the study's default `kind` and `length`. The band offset exists only for the
 * Bollinger kernel, and an absent offset makes both band columns absent too,
 * which is how the reference keeps the two plots and their fill hidden for
 * every other kind. The band's window starts at the first real value, as the
 * average's does.
 */
export declare function smoothingBlock(values: readonly number[], volumes: readonly number[], s: Settings, kind: string, length: number): {
    ma: (number | null)[];
    bbUpper: (number | null)[];
    bbLower: (number | null)[];
};
