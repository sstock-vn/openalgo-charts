/**
 * Resumable forms of the recursive kernels behind the built-ins, for their
 * `calcTail` (see ./tail). Each keeps in a plain object exactly what the batch
 * kernel keeps in locals and walks the same arithmetic in the same order, so a
 * tail resumed from a checkpoint lands on the batch result to the last bit.
 *
 * They are copies, and a copy can drift from its original. What holds them
 * together is tests/indicator-tail.test.ts: it drives every built-in's tail
 * against its full `calc` over random streams with gaps and missing values, so
 * a change to one side without the other fails there.
 *
 * A kernel still warming up keeps the run of values its seed will average,
 * never more than one window of them, so a checkpoint taken mid-warmup resumes
 * without reaching back into bars it no longer holds.
 *
 * A step that takes `bars` and `i` is driven by a machine (./tail), which
 * hands it the index of a bar it holds.
 */
import type { Bar } from '../index.js';
/** `seededSmoothing` in ./calc: an EMA or Wilder average seeded on the first complete finite window. */
export interface Seeded {
    run: number;
    value: number;
    seeded: boolean;
    recent: number[];
}
export declare const seeded: () => Seeded;
/** One step of `smaSeededEma` (exponential) or `rma` for a safe-integer period. */
export declare function smooth(st: Seeded, x: number, period: number, exponential: boolean): number;
/** `observedSmoothing` in ./calc under the propagate policy, as `smaSeededEma` runs it on a study output. */
interface Observed {
    count: number;
    seed: number[];
    value: number;
}
export declare const observed: () => Observed;
export declare function observedStep(st: Observed, x: number, period: number): number;
/** `trueRange` in the base bundle, at one bar: the first bar is its own high-low. */
export declare function trueRangeAt(bars: readonly Bar[], i: number): number;
/** `atr` in the base bundle: Wilder's average, seeded on `period` consecutive finite true ranges. */
interface Wilder {
    a: number;
    run: number;
    recent: number[];
}
export declare const wilder: () => Wilder;
export declare function atrStep(st: Wilder, t: number, period: number): number;
/** `rsi` in the base bundle: Wilder gains and losses, each leg seeded on its own. */
interface Rsi {
    primed: boolean;
    last: number;
    gain: number;
    loss: number;
    gainSeeded: boolean;
    lossSeeded: boolean;
    run: number;
    recent: number[];
}
export declare const rsiState: () => Rsi;
export declare function rsiStep(st: Rsi, x: number, period: number): number;
/** `supertrend` in the base bundle: the band a bar ends on, and which side it is. */
interface Supertrend {
    atr: Wilder;
    upper: number;
    lower: number;
    st: number;
    close: number;
    started: boolean;
}
export declare const supertrendState: () => Supertrend;
/** The stop at bar `i`, with its direction in `out` (-1 up, 1 down); NaN where the batch form skips. */
export declare function supertrendStep(st: Supertrend, bars: readonly Bar[], i: number, period: number, multiplier: number, out: {
    direction: -1 | 1;
}): number;
/** The parabolic stop and reverse in ./trend, one complete bar at a time. */
interface Sar {
    prev: Bar | null;
    prev2: Bar | null;
    rising: boolean;
    sar: number;
    ep: number;
    af: number;
}
export declare const sarState: (start: number) => Sar;
export declare function sarStep(st: Sar, bar: Bar, start: number, inc: number, max: number): number;
/** `windowMean` in ./window-mean at one bar, reading the series through `at`. */
export declare function meanAt(at: (j: number) => number, i: number, period: number): number;
export {};
