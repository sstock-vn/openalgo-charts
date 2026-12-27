import type { IndicatorDescriptor } from '../index.js';
export declare const RSI: IndicatorDescriptor;
export declare const MACD: IndicatorDescriptor;
export declare const STOCHASTIC: IndicatorDescriptor;
export declare const ADX: IndicatorDescriptor;
export declare const CCI: IndicatorDescriptor;
export declare const MFI: IndicatorDescriptor;
export declare const ATR: IndicatorDescriptor;
/**
 * CM Williams Vix Fix: a synthetic VIX from price alone.
 *
 * `wvf` is how far the current low sits below the highest close of the lookback,
 * as a percentage: a spike means capitulation. The signal is not the level but
 * the *breakout* (`wvf` piercing its own Bollinger upper band, or the top
 * percentile of its recent range), so the histogram carries two colours and the
 * bands are what it is measured against.
 */
export declare const WILLIAMS_VIX_FIX: IndicatorDescriptor;
