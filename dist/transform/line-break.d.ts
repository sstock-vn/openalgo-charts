/**
 * Line Break (ARCHITECTURE.md §6A). A new line forms only when the close breaks
 * beyond the extreme of the prior N lines (default 3). Renders with the
 * candlestick renderer (each line = a body). Incremental.
 */
import type { Bar } from '../model/bar.js';
import { type ISeriesTransform } from './transform.js';
export interface LineBreakOptions {
    /** Prior lines a close must break to draw a new one. Below 1 counts as 1. */
    lines: number;
}
export declare class LineBreakTransform implements ISeriesTransform {
    private readonly _n;
    private _lines;
    /** Volume of the bars pushed since the last line (transform.ts addVolume). */
    private _volume;
    constructor(options?: LineBreakOptions);
    reset(): void;
    clone(): LineBreakTransform;
    push(bar: Bar): Bar[];
}
