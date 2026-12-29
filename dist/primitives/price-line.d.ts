/**
 * Horizontal price line primitive (ARCHITECTURE.md §8). The reusable base for
 * order/SL/TP/alert/indicator-level lines: a line across the plot plus a fixed
 * price-axis tag and an optional broker-style segmented pill group on the
 * line ([badge][qty][label][close]) with hover / dragging states (the chart
 * passes `hoverId`/`dragId` on the render context) and a drag ghost at the
 * pre-drag price via `setDragGhost`. Interaction semantics are unchanged from
 * the classic tag: the close segment hit-tests as `${id}::close`, everything else drags.
 */
import type { IPrimitive, PrimitiveHost, PrimitiveRenderContext, PrimitiveHit, ZOrder } from './primitive.js';
import { type CanvasLineStyle } from '../render/grid.js';
export interface PriceLineOptions {
    price: number;
    color: string;
    /** Line thickness in media px. Default 1. */
    lineWidth?: number;
    /**
     * Two-state shorthand for `lineStyle`: `true` draws `'dashed'`. A retained
     * form rather than a deprecated one (COMPATIBILITY.md lists why); reach for
     * `lineStyle` when a line needs `'dotted'`.
     */
    dashed?: boolean;
    /**
     * Dash style, the three-way form of `dashed`. Set, it wins over the boolean;
     * unset, the boolean still decides, so a line built before this existed draws
     * exactly as it did.
     */
    lineStyle?: CanvasLineStyle;
    /** Price-axis tag text. Defaults to the formatted price. Hidden scales omit the tag. */
    label?: string;
    /** Solid colored badge segment at the start of the pill group (e.g. 'BUY', 'TP', 'SL'). */
    badge?: string;
    /** Quantity segment rendered as a neutral box after the badge. */
    qty?: string | number;
    /** Info text segment (order type, price, P&L ...): the classic left tag text. */
    leftLabel?: string;
    /**
     * Fraction of the plot width the line spans, measured from the right (price)
     * axis. 1 = full width (default); 0.3 = only the rightmost 30%, like a
     * partial-width order line. Visible scales also carry a price tag.
     */
    extentFromRight?: number;
    /** Draw a close (cancel) segment at the end of the pill group; hit-tests as `${id}::close`. */
    closeButton?: boolean;
    /** Stable id returned by hit-test (for click/drag routing). */
    id: string;
    /** Cursor hint when hovered (e.g. 'ns-resize' for draggable lines). */
    cursor?: string;
}
export declare class PriceLine implements IPrimitive {
    private _opts;
    private _host;
    private _ghostPrice;
    /** Pill-group geometry from the last draw (media px) for hit-testing. */
    private _group;
    constructor(opts: PriceLineOptions);
    attached(host: PrimitiveHost): void;
    detached(): void;
    get price(): number;
    /** Move the line; schedules a repaint via the host. */
    setPrice(price: number): void;
    /** Update the info segment text (e.g. live position P&L); repaints. */
    setLeftLabel(text: string): void;
    /**
     * Restyle in place; repaints. `id` is the hit-test handle the chart routes
     * clicks and drags through, so it is not patchable: swapping it under a
     * live drag would strand the gesture.
     *
     * A last-price line is the case this exists for: it has to follow the tick
     * direction, and only `setPrice` was updatable, so the colour was stuck at
     * whatever it was constructed with.
     */
    setOptions(patch: Partial<Omit<PriceLineOptions, 'id'>>): void;
    /**
     * Show a dimmed reference line at the pre-drag price while the user drags
     * (pass the original price on drag start, null on drag end to clear).
     */
    setDragGhost(price: number | null): void;
    options(): Readonly<PriceLineOptions>;
    zOrder(): ZOrder;
    autoscaleInfo(): {
        min: number;
        max: number;
    } | null;
    draw(ctx: CanvasRenderingContext2D, rc: PrimitiveRenderContext): void;
    hitTest(x: number, y: number, rc: PrimitiveRenderContext): PrimitiveHit | null;
}
