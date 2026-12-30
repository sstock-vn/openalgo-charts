/**
 * Free-standing shapes an indicator paints in its pane (ARCHITECTURE.md §8):
 * lines, boxes, labels and polylines anchored to time and price.
 *
 * One primitive holds the whole list rather than one primitive per shape. A
 * descriptor rebuilds its shapes on every recompute, so per-shape primitives
 * would mean attaching and detaching a dozen objects on every live tick, and
 * the pane would re-sort its z-order for each of them.
 *
 * Anchors are **times**, never logical indices: paging history in at the left
 * edge shifts every index, and a trendline pinned to an index would slide off
 * its pivots the moment it did.
 */
import type { IPrimitive, PrimitiveHost, PrimitiveRenderContext, PrimitiveHit, ZOrder } from './primitive.js';
import type { IndicatorDrawing } from '../model/indicator-registry.js';
import type { PriceScale } from '../scale/price-scale.js';
export declare class IndicatorDrawings implements IPrimitive {
    private _items;
    private _host;
    private _visible;
    private readonly _priceScale;
    /**
     * The labels and boxes that carry an id or a tooltip, where the last frame
     * put them. Only those are hit-testable: a bare trendline stays under the
     * pointer as pure ink, so hovering a busy study does not light up a cursor
     * on every ray it drew.
     */
    private _hits;
    /**
     * @param priceScale The scale prices are measured on, read on every frame
     * from that frame's context. Without it, or when it returns nothing, the
     * layer uses the scale its pane binds it to. Shapes quoted in the pane's own
     * price units, the way a study's price-pane shapes are, return
     * `rc.readoutPriceScale`: they then go wherever the candles' axis goes, and
     * the layer never holds an axis of its own or pins one in place.
     */
    constructor(priceScale?: (rc: PrimitiveRenderContext) => PriceScale | null | undefined);
    attached(host: PrimitiveHost): void;
    detached(): void;
    /** Over the series, under the crosshair: these are annotations on the data. */
    zOrder(): ZOrder;
    /**
     * A shape is drawn where the descriptor put it and never argues with the
     * scale. A projection reaching far above the data would otherwise squash the
     * study it annotates into a band a few pixels tall.
     */
    autoscaleInfo(): null;
    setItems(items: readonly IndicatorDrawing[]): void;
    setVisible(on: boolean): void;
    draw(ctx: CanvasRenderingContext2D, rc: PrimitiveRenderContext): void;
    /** Keep a label's or box's rect when it has something to say on hover or click. */
    private _recordHit;
    /**
     * The hovered shape's tooltip, as a plate clear of the shape: above it when
     * there is room, below it otherwise. Drawn last so it sits over everything
     * else in the layer, and only while the chart reports the pointer on it, so
     * it costs nothing on a frame with nothing hovered.
     */
    private _drawTooltip;
    hitTest(x: number, y: number): PrimitiveHit | null;
}
