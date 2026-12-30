import type { IndicatorDescriptor } from '../index.js';
/**
 * Negative Volume Index: the price path compounded across only the bars where
 * volume fell.
 */
export declare const NVI: IndicatorDescriptor;
/**
 * Positive Volume Index: the same construction as NVI over the complementary
 * set of bars, the ones where volume rose.
 */
export declare const PVI: IndicatorDescriptor;
/**
 * Price Volume Trend: a running total of each bar's percentage price change
 * weighted by the volume behind it.
 *
 * The distinction from On-Balance Volume is the weighting: OBV adds the whole
 * bar's volume on any up close, so a 0.1 percent drift and a 5 percent gap
 * count the same. PVT scales the contribution by how far price actually moved.
 */
export declare const PVT: IndicatorDescriptor;
/**
 * Percentage Volume Oscillator: MACD's construction applied to volume instead
 * of price, expressed as a percentage of the slow average.
 *
 * The percentage normalisation is the point: raw volume differences are not
 * comparable across symbols or across a decade of one symbol, whereas "the fast
 * average is 12 percent above the slow one" is.
 */
export declare const PVO: IndicatorDescriptor;
/**
 * Mass Index: how much the range is expanding relative to its own recent
 * expansion, summed over a window.
 *
 * The ratio of a 9-bar EMA of the range to a 9-bar EMA of *that* is near 1 while
 * volatility is steady and rises as the range widens, so the sum reads as
 * "volatility has been building for a while" rather than "this bar was wide".
 * The nested EMA is the parity trap in this file: its input is already `na` for
 * the first 8 bars, and the second average seeds past that rather than
 * propagating it, which is why the plot starts two warmups plus a window deep.
 */
export declare const MASS_INDEX: IndicatorDescriptor;
/**
 * Ulcer Index: the root-mean-square percentage drawdown from the window's
 * running high.
 *
 * Standard deviation treats an upside surprise as risk; this only counts the
 * distance below the recent peak, and squaring before averaging makes one deep
 * drawdown weigh more than several shallow ones. The reading is therefore a
 * measure of how uncomfortable holding the instrument was, not of how much it
 * moved, and it is 0 on any series that only rises.
 */
export declare const ULCER_INDEX: IndicatorDescriptor;
/** Every descriptor in this module, in picker order. */
export declare const INDEX_INDICATORS: readonly IndicatorDescriptor[];
