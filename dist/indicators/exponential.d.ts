import type { IndicatorDescriptor } from '../index.js';
/**
 * Zero Lag Exponential Moving Average: an EMA of the source pushed ahead by its
 * own change over half the length, so most of the lag an EMA carries on a trend
 * is taken back out.
 *
 *   lag   = floor((length - 1) / 2)
 *   data  = source + (source - source[lag])
 *   zlema = ema(data, length)
 *
 * `data` has no value for the first `lag` bars, so the EMA's first full window
 * ends at `lag + length - 1`: bar 28 at the default length of 20. On a straight
 * ramp with an odd length the line sits on the source exactly, which is the lag
 * it exists to remove.
 */
export declare const ZLEMA: IndicatorDescriptor;
/**
 * Variable Index Dynamic Average: an exponential average whose weight each bar
 * is scaled by how one-sided the recent movement was, so it follows a trend
 * and stands still in a range.
 *
 *   k     = |CMO(source, cmoLength)| / 100
 *   vidya = alpha * k * source + (1 - alpha * k) * vidya[1],  alpha = 2 / (length + 1)
 *
 * The seed is pinned: the line opens on the source itself at bar `cmoLength`,
 * the first bar with `cmoLength` changes behind it, because there is no prior
 * average to carry and starting from zero would drag the line up from the
 * floor of the chart. A window that did not move reads k = 0 and holds the
 * line, and a bar whose window holds a missing value is absent, with the line
 * resuming afterwards from the value it held.
 */
export declare const VIDYA: IndicatorDescriptor;
/**
 * Elder-Ray: how far buyers pushed the high above the consensus value, and how
 * far sellers pushed the low below it, the consensus being an EMA of the close.
 *
 *   bull = high - ema(close, length)
 *   bear = low  - ema(close, length)
 *
 * Both print from the EMA's first bar, `length - 1`. Bear power never exceeds
 * bull power, since a bar's low never tops its high, so where both are above
 * zero the bull column is the taller and where both are below the bear column
 * is the deeper.
 */
export declare const ELDER_RAY: IndicatorDescriptor;
/**
 * Schaff Trend Cycle: the MACD run through a stochastic twice, each pass
 * smoothed, so the trend the MACD measures turns into a cycle that spends its
 * time pinned near 0 or 100 and moves between them quickly.
 *
 *   macd = ema(source, fast) - ema(source, slow)
 *   f1   = 100 * (macd - lowest(macd, cycle)) / (highest(macd, cycle) - lowest(macd, cycle))
 *   pf   = pf[1] + factor * (f1 - pf[1]), seeded on the first f1
 *   f2   = the same stochastic of pf over cycle
 *   stc  = stc[1] + factor * (f2 - stc[1]), seeded on the first f2
 *
 * A window with no range repeats the stochastic's previous reading, and before
 * there is one the bar is absent, so a series that never moves prints nothing.
 * The first value lands at `slow + 2 * cycle - 3`: the MACD's warmup, then one
 * full window for each stochastic, bar 67 at the defaults.
 */
export declare const SCHAFF_TREND_CYCLE: IndicatorDescriptor;
export declare const EXPONENTIAL_INDICATORS: readonly IndicatorDescriptor[];
