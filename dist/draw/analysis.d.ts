/** Pure OHLCV analysis. Inputs are sorted by ascending UTC timestamp. */
import type { Bar } from '../index.js';
/** Partial results have unavailable anchor history, missing volume or unusable prices. */
export type AnalysisStatus = 'ready' | 'partial' | 'missing-volume' | 'zero-volume' | 'empty' | 'invalid-data';
export type AnchoredVwapSource = 'hlc3' | 'close' | 'hl2' | 'ohlc4';
export interface AnchoredVwapOptions {
    source?: AnchoredVwapSource;
}
export interface AnchoredVwapPoint {
    time: number;
    value: number;
    /** Volume-weighted population standard deviation of the selected source. */
    deviation: number;
    /** Do not connect a line across an omitted observation. */
    breakBefore: boolean;
}
export interface AnchoredVwapResult {
    status: AnalysisStatus;
    /** The requested anchor precedes the earliest supplied bar. */
    historyPartial: boolean;
    points: AnchoredVwapPoint[];
    missingVolumeBars: number;
    invalidPriceBars: number;
}
export interface FixedRangeVolumeProfileOptions {
    /** Requested price rows, rounded and clamped to 4..200. Fewer rows are used when prices cannot represent distinct edges. Default 48. */
    rows?: number;
    /** Percentage of volume in the contiguous area around the POC, 1..100. Default 70. */
    valueArea?: number;
}
export interface AnalysisProfileRow {
    low: number;
    high: number;
    volume: number;
    valueArea: boolean;
}
export interface FixedRangeVolumeProfileResult {
    status: AnalysisStatus;
    /** The requested range begins before the earliest supplied bar. */
    historyPartial: boolean;
    rows: AnalysisProfileRow[];
    totalVolume: number;
    /** Midpoint of the largest row. Ties choose the lower price. */
    poc: number | null;
    valueAreaLow: number | null;
    valueAreaHigh: number | null;
    missingVolumeBars: number;
    invalidPriceBars: number;
}
export declare function analysisNumber(value: unknown, fallback: number, min: number, max: number): number;
/**
 * In time-sorted `bars`, the index of the first bar at or after `time`, or
 * with `upper` the first after it: a window found without scanning the
 * loaded history around it.
 */
export declare function timeBound(bars: readonly {
    time: number;
}[], time: number, upper?: boolean): number;
/**
 * Accumulate from the first bar at or after the anchor, including the live tail.
 * Missing volume is omitted and reported; zero volume adds no statistical weight.
 * Recompute on each call so mutations of the forming candle are always visible.
 */
export declare function anchoredVwapAnalysis(bars: readonly Bar[], anchorTime: number, options?: AnchoredVwapOptions): AnchoredVwapResult;
/**
 * Estimate a volume histogram over the inclusive timestamp range. Each candle's
 * volume is uniform over low..high; this is not trade-by-trade volume. Difference
 * arrays distribute interior rows without visiting each row per candle. Row
 * lookup is bounded by 200 edges: O(bars log(rows) + rows).
 */
export declare function fixedRangeVolumeProfileAnalysis(bars: readonly Bar[], fromTime: number, toTime: number, options?: FixedRangeVolumeProfileOptions): FixedRangeVolumeProfileResult;
