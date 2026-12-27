/** Per-bar position levels from the instrument itself, with no external alignment. */
import type { IndicatorDescriptor } from '../index.js';
/** A missing observation breaks the line; it is not an empty position. */
export declare const OPEN_INTEREST: IndicatorDescriptor;
/** Adjacent observations only: a gap cannot support a bar-on-bar change. */
export declare const OPEN_INTEREST_CHANGE: IndicatorDescriptor;
/**
 * Price and position changes describe a regime, not a second price series.
 * Publish candle colors only, so the study cannot distort the instrument axis.
 */
export declare const OPEN_INTEREST_BUILDUP: IndicatorDescriptor;
