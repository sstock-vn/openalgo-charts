/**
 * The crosshair a linked chart shows for someone else's cursor.
 *
 * The engine's own crosshair is driven by the pointer that is inside that
 * chart, and there is exactly one of them per chart. A follower needs a second,
 * independent one, so it is a primitive rather than anything in the core: it
 * sits on the `top` z-order, which is the layer `Pane.paintTop` repaints for a
 * cursor move, so a linked crosshair costs the same overlay repaint the native
 * one does.
 *
 * Two deliberate differences from the native crosshair:
 *
 * - **Vertical line only.** The horizontal line marks a price, and the price
 *   under a cursor on another instrument is not a price on this one. On a grid
 *   of four symbols a mirrored price line would be a straight lie four times
 *   over. The vertical line marks an instant, and an instant is shared.
 * - **Drawn at reduced opacity**, in the follower's own crosshair colour, so it
 *   reads as a reflection of a cursor somewhere else rather than a second
 *   cursor in this chart.
 */
import type { IPrimitive, PrimitiveHost, PrimitiveRenderContext, ZOrder } from '../primitives/primitive.js';
/** Opacity of a linked crosshair relative to the pane's own crosshair colour. */
export declare const LINK_CROSSHAIR_ALPHA = 0.55;
export declare class LinkCrosshair implements IPrimitive {
    private _index;
    private _host;
    attached(host: PrimitiveHost): void;
    detached(): void;
    zOrder(): ZOrder;
    /** The follower's own logical index to draw at; null draws nothing. */
    index(): number | null;
    /** Move (or clear) the line. Repaints only when something actually changed. */
    setIndex(index: number | null): void;
    draw(ctx: CanvasRenderingContext2D, rc: PrimitiveRenderContext): void;
}
