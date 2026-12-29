/**
 * Series transform pipeline (ARCHITECTURE.md §6A, Family B). A transform
 * re-buckets raw OHLC into a derived element series driven by price movement,
 * not the clock. A transform is incremental: `push` takes each source bar
 * once, in time order, and never recomputes what came before. Every push moves
 * the state, so a bar that is still forming is not pushed on each tick (that
 * counts it again every time); a live chart pushes it through a `clone` of
 * the state instead and pushes it for good once it has closed (see ./live).
 *
 * Each derived element is a Bar carrying its source formation time. Because the
 * time scale is index-based, derived elements get uniform spacing automatically
 * (the "ordinal" axis); axis labels read each element's formation time. We only
 * post-process times to be strictly increasing so the shared DataLayer keeps
 * every element on its own logical index (no collisions when many elements form
 * within one source bar).
 */
import type { Bar } from '../model/bar.js';
export interface ISeriesTransform {
    /** Reset to initial state (start of a fresh batch / re-subscribe). */
    reset(): void;
    /** Feed one source bar; return 0..n newly *completed* derived elements. */
    push(bar: Bar): Bar[];
    /** Optional: emit any in-progress element at end of data. */
    flush?(): Bar[];
    /**
     * Optional: an independent copy of the state, for a live chart to push the
     * forming bar through. `push` changes state on every call, so the bar that
     * is still forming is pushed into a copy on each tick and into the transform
     * itself only once it has closed. The built-in transforms all have one.
     */
    clone?(): ISeriesTransform;
}
/**
 * A shallow copy of a transform: its prototype and every field. A field that
 * holds an object is shared, so a transform whose state has one copies it
 * after this.
 */
export declare function copyState<T extends object>(transform: T): T;
/**
 * Whether a bar has four finite prices. One without is a gap (a whitespace
 * point reaches a transform as a NaN bar): the price-driven transforms skip it
 * as if it were not there, and Heikin Ashi keeps its slot as an empty candle.
 * One NaN taken into a running ATR, a range bar's extremes or a first line
 * stays in every element after it.
 */
export declare function isPriced(bar: Bar): boolean;
/**
 * The volume traded while an element formed. A price-driven element is many
 * source bars, or a part of one, so a study reading volume on it needs the sum
 * of the bars pushed since the element before it. Without it every volume study
 * on a brick chart read nothing and drew a flat zero. NaN means no bar has
 * reported a volume, which leaves elements without one, as they always were: an
 * index, or a feed that sends no volume, draws and computes exactly as before.
 */
export declare function addVolume(sum: number, bar: Bar): number;
/**
 * Give the elements one bar completed their volume: the tally on the first,
 * 0 on the rest, so a running total such as OBV keeps counting instead of
 * turning NaN. Returns the tally the next element starts from.
 */
export declare function settleVolume(out: Bar[], sum: number): number;
/** `element` carrying `sum` as its volume, or unchanged when no bar reported one. */
export declare function withVolume(element: Bar, sum: number): Bar;
/**
 * Make times strictly increasing (collisions bumped by +1s) so the DataLayer
 * assigns one logical index per element. Labels stay within a few seconds of
 * the real formation time.
 */
export declare function ensureIncreasingTimes(bars: readonly Bar[]): Bar[];
/** Run a transform over a full batch of bars (history load). */
export declare function runTransform(transform: ISeriesTransform, bars: readonly Bar[]): Bar[];
