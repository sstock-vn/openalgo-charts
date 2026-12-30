/**
 * Average True Range: Wilder's ATR, matching `openalgo.atr(high, low, close, 14)`.
 * Shared by the Supertrend indicator. True range of the first bar is high-low.
 */
/** True range series. tr[0] = high[0]-low[0]; thereafter the classic 3-way max. */
export declare function trueRange(high: readonly number[], low: readonly number[], close: readonly number[]): number[];
/**
 * Wilder ATR. The first value is the SMA of the first `period` consecutive
 * finite true ranges, so on complete data it lands at index period-1. A missing
 * or overflowing true range leaves its own slot NaN and keeps the average, and
 * the next finite one carries on from it: a gap costs only the bars it covers.
 */
export declare function atr(high: readonly number[], low: readonly number[], close: readonly number[], period?: number): number[];
