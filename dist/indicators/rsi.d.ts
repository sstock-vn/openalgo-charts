/**
 * Relative Strength Index using Wilder smoothing.
 *
 * Uses Wilder smoothing (RMA): the first average gain/loss is the simple mean of
 * a complete finite window of `period` deltas, then each subsequent average
 * carries `(prev*(period-1) + current)/period`. Missing deltas preserve seeded
 * state but emit NaN. Each leg retries an unavailable seed independently.
 */
import type { Bar } from '../model/bar.js';
/** Wilder RSI over a numeric series. Returns NaN for the first `period` slots. */
export declare function rsi(values: readonly number[], period?: number): number[];
/**
 * RSI of bar closes as plottable bars (close = rsi). Warmup bars carry NaN so a
 * `line` series breaks cleanly before the first value (the renderer skips
 * non-finite points) instead of dropping to zero.
 */
export declare function rsiSeries(bars: readonly Bar[], period?: number): Bar[];
