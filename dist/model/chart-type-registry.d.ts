/**
 * Chart-type registry (ARCHITECTURE.md §6A). Every series type registers a
 * descriptor: how to draw it and how it contributes to autoscale. The core
 * iterates descriptors, so adding a style is one registration and no core change.
 * The time-indexed types register here; the transform tier registers the ones
 * it draws from its own elements (Point & Figure, Kagi).
 */
import type { Bar } from './bar.js';
import type { SeriesStyle } from '../render/series-style.js';
import type { ChartTheme } from '../theme.js';
export type SeriesType = 'candlestick' | 'hollow-candle' | 'volume-candle' | 'bar' | 'high-low' | 'line' | 'line-markers' | 'step' | 'area' | 'hlc-area' | 'baseline' | 'column' | 'histogram' | 'point-figure' | 'kagi';
export interface DrawItem {
    x: number;
    bar: Bar;
    /**
     * Close of the bar left of the visible range, carried on the first item only.
     * Previous-close candle colouring is the one renderer that reads it, because
     * it is the one that needs a reference the visible window does not hold.
     */
    prevClose?: number;
    /**
     * Set only on the neighbour a `connectsBars` renderer gets beyond each edge
     * of the view: the x (media px) of the plot edge between it and the bars in
     * view, 0 on the left and the plot width on the right. That neighbour can
     * sit millions of pixels off screen (a level held for a session on an axis
     * of five-second bars), so a renderer cuts the segment to it at this x,
     * plus whatever its stroke needs, rather than draw it all the way out, and
     * paints nothing of the neighbour's own (a marker, a body).
     */
    edgeX?: number;
}
export interface SeriesRenderContext {
    plotHeight: number;
    maxVolume: number;
    theme: ChartTheme;
}
export interface RendererEntry {
    defaultStyle: SeriesStyle;
    /** True for the price series whose last close drives the last-price line. */
    isPriceSeries: boolean;
    /**
     * True for a renderer that draws a segment from each bar to the next (a
     * line, a step, an area, kagi). Its items then carry the nearest bar beyond
     * each edge of the view as well, marked with `edgeX`, so the segment that
     * crosses an edge is drawn: a sparse line (a level held for an hour, a
     * position that steps twice a session) would otherwise lose the part that
     * enters from off screen. Such a renderer cuts that segment at `edgeX`.
     */
    connectsBars?: boolean;
    /**
     * Paint the items on a bitmap-scope 2D context: the bars in view, and for a
     * `connectsBars` renderer the neighbour beyond each edge (`DrawItem.edgeX`).
     * On screen the pane reaches this through its render backend
     * (src/render/backend.ts); the 2D backend calls it as is, and the vector
     * export calls it directly on the serialising target.
     */
    draw(ctx: CanvasRenderingContext2D, items: readonly DrawItem[], toY: (v: number) => number, barSpacing: number, dpr: number, style: SeriesStyle, rc: SeriesRenderContext): void;
    /** Min/max price contribution of one bar to autoscale. */
    extents(bar: Bar, style: SeriesStyle): {
        min: number;
        max: number;
    };
}
/** Register a chart type. `type` accepts a built-in `SeriesType` or any custom string. */
export declare function registerChartType(type: SeriesType | (string & {}), entry: RendererEntry): void;
export declare function getChartType(type: SeriesType | (string & {})): RendererEntry;
export declare function registeredChartTypes(): string[];
