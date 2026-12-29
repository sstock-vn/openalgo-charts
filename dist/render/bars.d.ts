/**
 * Bar-family renderers (ARCHITECTURE.md §6A): OHLC bars, high-low bars, and
 * columns. Pure geometry helpers are split out for unit testing.
 */
import type { Bar } from '../model/bar.js';
import type { SeriesStyle } from './series-style.js';
export interface BarDrawItem {
    x: number;
    bar: Bar;
    /**
     * Close of the bar immediately before this one when that bar is not itself in
     * `items`, which is the case for the first visible bar after a scroll. Only
     * read when `colorByPreviousClose` is on, and only for the first item.
     */
    prevClose?: number;
}
interface BarGeometry {
    cx: number;
    yOpen: number;
    yClose: number;
    yHigh: number;
    yLow: number;
    up: boolean;
}
/** Pure: device-pixel geometry for one OHLC bar. */
export declare function barGeometry(item: BarDrawItem, toY: (v: number) => number, dpr: number): BarGeometry;
/**
 * Device px of an OHLC bar's stroke at this spacing: a fifth of the spacing,
 * and never under a device pixel. Packed bars stay hairlines, exactly as they
 * always drew; as zooming in gives each bar room, the range and both ticks
 * grow bolder with it, so a zoomed-in bar chart reads as bars rather than as
 * threads between wide gaps. Below ten media px of spacing at a pixel ratio of
 * one this is the one pixel stroke of before.
 */
export declare function barStrokeWidth(barSpacing: number, dpr: number): number;
/** OHLC bars: vertical high to low, left tick = open, right tick = close. */
export declare function drawBars(ctx: CanvasRenderingContext2D, items: readonly BarDrawItem[], toY: (v: number) => number, barSpacing: number, dpr: number, style: SeriesStyle, highLowOnly?: boolean): void;
/** Columns: filled bars from a base value up to each bar's close. */
export declare function drawColumns(ctx: CanvasRenderingContext2D, items: readonly BarDrawItem[], toY: (v: number) => number, barSpacing: number, dpr: number, style: SeriesStyle): void;
export {};
