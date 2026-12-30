/**
 * The top drawing layer of a pane, with what the controller's gestures need
 * of it besides painting drawings: the render context the chart last painted
 * or hit-tested the pane with, which a gesture measures drawings against the
 * same way a click is measured, and what the gestures show over every drawing
 * on the overlay tier: the box a Ctrl+drag selects with, and the ring that
 * marks the eraser's reach at the pointer.
 *
 * The context is kept rather than rebuilt from the chart because it is the
 * exact one the pane hands its primitives: the bound scale, the plot size and
 * the readout scale a moved axis leaves. Its scales are the chart's live
 * objects, so one kept from an earlier frame maps as the chart maps now.
 */
import type { PrimitiveHit, PrimitiveHost, PrimitiveRenderContext } from '../index.js';
import type { ScreenPoint } from './types.js';
import { DrawingLayer } from './layer.js';
/** A rectangle on a pane's plot, in plot-relative media px, corners in any order. */
export interface GestureBox {
    x0: number;
    y0: number;
    x1: number;
    y1: number;
}
export declare class GestureLayer extends DrawingLayer {
    private _overlayHost;
    private _rc;
    private _box;
    private _ring;
    constructor();
    attached(host: PrimitiveHost): void;
    detached(): void;
    draw(ctx: CanvasRenderingContext2D, rc: PrimitiveRenderContext): void;
    hitTest(x: number, y: number, rc: PrimitiveRenderContext): PrimitiveHit | null;
    /**
     * The context drawings on this pane are measured in, as the layer paints
     * and hit-tests them (on the readout scale when a host moved the axis), or
     * null while the chart has neither painted nor hit-tested the pane.
     */
    context(): PrimitiveRenderContext | null;
    /** The selection box to paint, or null for none. */
    setBox(box: GestureBox | null): void;
    box(): GestureBox | null;
    /** The eraser's ring at `at` (plot media px) with its reach, or null for none. */
    setRing(at: ScreenPoint | null, radius?: number): void;
    /** A hollow ring in the axis text colour, as the magnet's ring is. */
    private _drawRing;
    /**
     * A translucent box with a thin solid rim in the drawing colour of the
     * theme, clipped to the plot: solid so it never reads as the crosshair,
     * whose lines are dashed and grey.
     */
    private _drawBox;
}
