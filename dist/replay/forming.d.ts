import type { Bar } from '../model/bar.js';
/**
 * The partial bar replay shows while a displayed bar forms: what the finer bars
 * consumed so far say, held inside the displayed bar the bucket closes on.
 *
 * A bucket closes on the displayed bar verbatim, so every step before it has to
 * be a bar that can still grow into that one, the way a live candle grows: its
 * open is its first trade and never moves, its high only rises, its low only
 * falls and its volume only adds. Two feeds disagree in practice (an exchange's
 * official open against the first minute's open, a vendor's minute extremes
 * against its daily ones, minute volumes that do not sum to the day's). Taking
 * the forming values from the finer feed alone let the open jump when the bucket
 * closed and the high fall back, and an indicator read off the forming bar saw a
 * price the closed bar then denied.
 *
 * So the open is the displayed bar's from the first step, the finer extremes and
 * close are held inside the displayed bar's range, and volume stops at the
 * displayed bar's. Where the feeds agree nothing is held, and each step is
 * exactly the aggregate of the finer bars so far.
 *
 * `raw` is that aggregate; its open is not used. A displayed bar without finite
 * prices has no range to hold anything inside, and `raw` is returned as it is.
 */
export declare function formingWithin(raw: Bar, final: Bar): Bar;
/**
 * Fold one finer bar into a running aggregate. The extremes take the finer bar's
 * open and close as well as its high and low, so a finer bar whose close lies
 * outside its own range cannot widen one step and let the next one narrow again.
 */
export declare function foldFiner(into: Bar, sub: Bar): void;
/** A running aggregate started from its first finer bar, stamped with the bucket's time. */
export declare function startFiner(sub: Bar, time: number): Bar;
/**
 * Step `step` (0-based) of `steps` for a bar that no finer bar covers, formed
 * along a simulated path. The last step is the bar itself, so callers ask this
 * only for the steps before it.
 *
 * The path runs from the open to the extreme nearer it, across to the other
 * extreme and on to the close (on a tie, low first when the bar closes up and
 * high first when it closes down), and each step covers the same share of that
 * distance. The bar keeps its open from the first step, reaches its real high
 * and low, and its extremes only widen, as a traded bar's do. The order of the
 * extremes is an assumption, not a record: a bar's prices say where it went and
 * not when, which is why replay reports these steps as simulated. Volume grows
 * in proportion. Open interest holds `oi`, the last reading known before the
 * bar, because the bar's own is not known until it closes.
 */
export declare function simulatedForming(final: Bar, step: number, steps: number, oi?: number): Bar;
