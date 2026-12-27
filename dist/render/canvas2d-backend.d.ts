/**
 * The shipped render backend: series painted by their registry renderer on the
 * pane's own 2D context. This is the path every chart took before the port
 * existed, so it is the reference the other backends are held to, pixel for
 * pixel (tests/e2e/render-parity.spec.ts).
 */
import type { DrawItem, RendererEntry, SeriesRenderContext } from '../model/chart-type-registry.js';
import type { SeriesStyle } from './series-style.js';
import { type IRenderBackend } from './backend.js';
export declare class Canvas2dBackend implements IRenderBackend {
    readonly kind = "canvas2d";
    private _canvas;
    private _ctx;
    mount(canvas: HTMLCanvasElement, ctx2d: CanvasRenderingContext2D | null): void;
    /**
     * Nothing to do: the pane's `CanvasLayer` owns the backing store and sized it
     * already. Re-sizing it here would clear a bitmap that was just painted.
     */
    resize(_widthPx: number, _heightPx: number, _dpr: number): void;
    /** The same clear `CanvasLayer.clearBitmap` does, so the op stream is unchanged. */
    beginFrame(clear: boolean): void;
    drawSeries(entry: RendererEntry, items: readonly DrawItem[], priceToY: (price: number) => number, barSpacing: number, dpr: number, style: SeriesStyle, rc: SeriesRenderContext): void;
    /** Every call above drew straight to the canvas; there is nothing to flush. */
    endFrame(): void;
    overlay2d(): CanvasRenderingContext2D | null;
    destroy(): void;
}
