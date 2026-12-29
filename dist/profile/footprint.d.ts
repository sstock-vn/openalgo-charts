/**
 * Footprint & order flow (ARCHITECTURE.md §6A, Family C). Per-candle bid/ask
 * volume at each price, delta, and imbalance, plus cumulative delta and
 * stacked-imbalance detection across bars.
 *
 * DATA DEPENDENCY (honest): this needs trade-by-trade data classified bid/ask
 * (was each print at the bid or the ask?). OpenAlgo serves live depth + tick LTP
 * but does not store historical classified trades by default, so footprint is
 * either live-session-only or needs a tick-recorder backend. The computation
 * here is pure and broker-agnostic; feeding it is the integration step.
 */
import type { FootprintBar, FootprintCell } from './profile-model.js';
export interface ClassifiedTrade {
    price: number;
    qty: number;
    /** Whether the print hit the bid (sell-initiated) or the ask (buy-initiated). */
    side: 'bid' | 'ask';
}
/** Options shared by `computeFootprint` and `FootprintAggregator`. */
export interface FootprintBuildOptions {
    /**
     * Count only single prints of at least this raw quantity. Smaller prints still
     * open their row (it shows zero) and still set the bar's open, high, low and
     * close, so the ladder keeps its full range. 0, the default, counts every print.
     */
    minTradeSize?: number;
}
/** Price at the centre of the row holding `price`, on the same grid as `bucketPrice`. */
export declare function footprintRowPrice(price: number, tickSize: number, rowTicks: number): number;
/** Internal: validated `minTradeSize`. */
export declare function minTradeSizeOf(options: FootprintBuildOptions | undefined): number;
/**
 * Build one bar's footprint from its classified trades.
 *
 * `rowTicks` is the same multiplier the market profile uses: rows are
 * `tickSize * rowTicks` tall, so a trader can widen bricks without pretending
 * the instrument has a coarser tick. Nifty at 0.1 with 2-point bricks is
 * `computeFootprint(t, trades, 0.1, 20)`.
 */
export declare function computeFootprint(time: number, trades: readonly ClassifiedTrade[], tickSize: number, rowTicks?: number, options?: FootprintBuildOptions): FootprintBar;
/**
 * Internal: every print's volume at its own tick, before the size filter. Only
 * the bar's two extremes are ever read back, for unfinished auctions.
 */
export declare function addTickVolume(ticks: Map<number, [number, number]>, trade: ClassifiedTrade, tickSize: number): void;
/** Internal: bid and ask volume of every print at the bar's high and low ticks. */
export declare function auctionAt(ticks: ReadonlyMap<number, [number, number]>, high: number, low: number, tickSize: number): NonNullable<FootprintBar['auction']>;
export interface Imbalance {
    price: number;
    side: 'buy' | 'sell';
}
/** Internal shared validation for batch and streaming footprints. */
export declare function footprintRowSize(tickSize: number, rowTicks: number): number;
/** Internal shared validation; zero quantity is allowed and still counts as a record. */
export declare function validateClassifiedTrade(trade: ClassifiedTrade): void;
/** More empty rows than this in one gap means the row step is wrong for the bar, not that rows went untraded. */
export declare const MAX_EMPTY_ROWS = 1000;
/**
 * Diagonal imbalances compare ask at P with bid one row below, and bid at P
 * with ask one row above. A row between the bar's high and low that never
 * traded holds zero volume, so a cell beside it is compared with zero (since
 * 2.6.4; through 2.6.3 such a cell was not compared). The rows beyond the
 * bar's high and low are not compared at all. Supply rowSize for sparse
 * ladders; legacy callers infer the minimum observed gap, which cannot
 * distinguish uniformly missing rows from a coarser grid. Positive volume
 * against a zero opposing volume is an imbalance; zero against zero is not.
 * threshold is the minimum dominant-side quantity (inclusive).
 */
export declare function diagonalImbalances(cells: readonly FootprintCell[], ratio?: number, rowSize?: number, threshold?: number): Imbalance[];
/** Running cumulative delta across a sequence of footprint bars. */
export declare function cumulativeDelta(bars: readonly FootprintBar[]): number[];
export interface StackedImbalance {
    startPrice: number;
    endPrice: number;
    side: 'buy' | 'sell';
    count: number;
}
/** Runs of minStack+ adjacent diagonal imbalances, tracked independently per side. */
export declare function stackedImbalances(cells: readonly FootprintCell[], ratio?: number, minStack?: number, rowSize?: number, threshold?: number): StackedImbalance[];
