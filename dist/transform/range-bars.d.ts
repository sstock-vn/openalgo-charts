/**
 * Range bars (ARCHITECTURE.md §6A). A new bar completes when its high−low
 * reaches the configured range. Built from the close sequence; renders with the
 * candlestick renderer. Incremental: the in-progress bar is emitted by flush().
 * The range is a threshold, not a fixed span: a close that jumps past it
 * completes one bar covering the whole jump, never invented bars inside it.
 */
import type { Bar } from '../model/bar.js';
import { type ISeriesTransform } from './transform.js';
export interface RangeOptions {
    /** High-to-low span that closes a bar. The constructor throws unless it is above 0. */
    range: number;
}
export declare class RangeBarsTransform implements ISeriesTransform {
    private readonly _range;
    private _cur;
    /** Volume of the bars in the bar in progress (transform.ts addVolume). */
    private _volume;
    constructor(options: RangeOptions);
    reset(): void;
    clone(): RangeBarsTransform;
    push(bar: Bar): Bar[];
    flush(): Bar[];
}
