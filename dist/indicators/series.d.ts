/**
 * Small series rules the built-ins share: what a plot offset does at the
 * edges, what a missing volume is, how two same-length series combine. One
 * copy each, so a correction lands everywhere. Tier-internal: the tier index
 * does not re-export them.
 */
import type { Bar } from '../index.js';
/**
 * the reference `plot(..., offset = k)`, baked into the column: the value computed on
 * bar `i` lands in slot `i + k`, so a positive `k` draws later and a negative
 * one earlier. A slot nothing lands in is NaN, and values pushed past either
 * end are dropped. `k` is whole: every caller reads it through `offsetOf` or
 * `int`, or passes a constant.
 */
export declare function shift(values: readonly number[], k: number): number[];
/** `shift` for a condition series, `k` of zero or more. An out-of-range flag reads as false. */
export declare function shiftFlags(flags: readonly boolean[], k: number): boolean[];
/**
 * A column holding one value on every bar, warmup slots included. The shaded
 * band between two reference levels is a fill between two such columns:
 * `fills` resolves its keys out of the `calc` result rather than out of the
 * declared plots, so a level that is never plotted can still anchor a band. It
 * must stay non-null throughout, because the shading covers the whole pane and
 * not just the stretch where the study prints.
 */
export declare const constant: (n: number, value: number) => (number | null)[];
/**
 * the reference `nz(volume)`: a bar the feed gave no usable volume for traded nothing.
 * `?? 0` would cover only an absent volume, and one NaN would then reach a
 * running total and blank it for the rest of the history.
 */
export declare const volumeOf: (b: Bar) => number;
/** `f` over two series pairwise, for two series that hold one value per bar each. */
export declare function zip<A, B>(a: readonly A[], b: readonly B[], f: (x: A, y: B) => number): number[];
