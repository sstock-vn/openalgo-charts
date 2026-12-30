/**
 * Histogram renderer (ARCHITECTURE.md §6), used for volume and for a study's
 * histogram plots. Bars are drawn from a base value (0) up to each bar's
 * close. Columns are drawn by `drawColumns` in bars.ts.
 */
import type { Bar } from '../model/bar.js';
export interface HistogramStyle {
    color: string;
    /** Value the bars grow from (default 0). */
    base: number;
}
export declare const DEFAULT_HISTOGRAM_STYLE: HistogramStyle;
interface HistogramDrawItem {
    x: number;
    bar: Bar;
}
export declare function drawHistogram(ctx: CanvasRenderingContext2D, items: readonly HistogramDrawItem[], valueToY: (value: number) => number, barSpacing: number, dpr: number, style?: HistogramStyle): void;
export {};
