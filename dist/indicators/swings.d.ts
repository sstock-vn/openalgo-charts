import type { IndicatorDescriptor } from '../index.js';
/**
 * ZigZag: the swings that are left once every move smaller than `deviation`
 * percent is filtered out. The percent-reversal definition:
 *
 * - While a swing rises, its end is the highest high since it began. A bar
 *   whose low is at least `deviation` percent below that high confirms the high
 *   as a swing point and starts a falling swing at the bar's low. A falling
 *   swing is the mirror image. A bar that makes a new extreme extends the swing
 *   even when its other end would also have reversed it, and a tie keeps the
 *   earlier bar.
 * - Before the first reversal the highest high and the lowest low since the
 *   first bar are both open, and the first time they lie `deviation` percent
 *   apart, the earlier of the two becomes the first swing point.
 *
 * `zigzag` holds each swing point's price on its own bar, the running end of
 * the last leg included, and nothing elsewhere; the legs are drawn between
 * them, the last one dashed. Only the last leg ever repaints. On a live tick
 * that makes a new extreme its end moves onto the forming bar and the bar it
 * left reads empty again; a tick that retraces by `deviation` confirms the end
 * and starts a new last leg on the forming bar; a corrected bar can move the
 * end back. Confirmed swing points never move, and `calcTail` returns exactly
 * what a full `calc` of the same bars does (see `zigzagTail`).
 *
 * The legs are shapes, not a plot, so a leg is straight on a logarithmic scale
 * too, and they take their colour, opacity, thickness and line style from the
 * plot's own style settings.
 */
export declare const ZIGZAG: IndicatorDescriptor;
/**
 * 52 Week High/Low: the highest high and the lowest low of the 52 weeks ending
 * with each bar, as two step lines.
 *
 * The window is calendar time, not a bar count: the 364 days, counted in the
 * chart's zone, that end on the bar's own day. On daily bars that is the bar
 * and the 52 weeks of sessions before it, so a high made on a Friday leaves the
 * window on the Friday 52 weeks later; on intraday bars it is every bar of
 * those days.
 *
 * The warmup is pinned to the history: a bar prints only once the loaded bars
 * begin before its window's first day, so no bar of the window can be missing.
 * A chart with less than a year loaded therefore draws nothing rather than a
 * shorter range under a 52 week name, and on an intraday chart the study needs
 * a year of that interval's history to start. A bar with no high or low is
 * skipped and costs the window nothing else.
 */
export declare const HIGH_LOW_52_WEEK: IndicatorDescriptor;
export declare const SWING_INDICATORS: readonly IndicatorDescriptor[];
