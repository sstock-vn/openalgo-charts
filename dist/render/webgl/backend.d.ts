/**
 * The WebGL2 render backend: the series pass rasterised on the GPU, everything
 * else exactly where the 2D backend leaves it.
 *
 * How it sits in the pane. The pane's base canvas keeps its 2D context, and
 * the backend is handed that context at `mount`, the same way the 2D backend
 * is. The GPU draws into a separate surface that is never in the document:
 * one WebGL2 context shared by every pane of every chart on the page (a
 * browser allows around sixteen live contexts, and a dashboard of a few
 * multi-pane charts would exhaust that at one per pane). `endFrame` renders
 * the frame's batch and blits the surface into the base canvas with one
 * `drawImage`, under the pane's current transform and plot clip, at the
 * exact point in the frame where the 2D backend would have painted the same
 * series. The composite is a GPU-side copy in every accelerated browser.
 *
 * That one decision is what keeps the rest of the engine unchanged: the pane
 * still owns one canvas per layer, the grid stays under the series and the
 * price lines and drawings over them, `takeScreenshot` and the context-menu
 * freeze still read `pane.base.element`, and a parity spec counting canvases
 * per pane counts the same number.
 *
 * What is drawn natively is every Family-A type: candles (plain, hollow,
 * volume), bars, high-low, line, line-markers, step, area, HLC area,
 * baseline, column and histogram. Each emitter mirrors its 2D renderer
 * branch for branch and takes its geometry from the same functions
 * (`candleGeometry`, `optimalBarWidth`, `candleTier`, `barGeometry`, and the
 * line renderers' `project`, `projectSteps` and `trimToView`), so the two
 * backends agree on which device pixels a bar covers. Anything else (kagi,
 * point and figure, a custom type) falls back: the batch so far is flushed
 * to keep z-order, and the entry's own renderer paints on the 2D context.
 * A lost context takes the same fallback for the whole frame, so the chart
 * never goes blank while the GPU is away; when the context comes back the
 * program is rebuilt and the next frame is on the GPU again.
 */
import type { DrawItem, RendererEntry, SeriesRenderContext } from '../../model/chart-type-registry.js';
import { type SeriesStyle } from '../series-style.js';
import type { IRenderBackend } from '../backend.js';
import { VertexBatch } from './batch.js';
import { ColorCache } from './color.js';
/**
 * What the shared context is created on: a detached canvas or an
 * OffscreenCanvas. Only the members the device touches, so a test can hand
 * in a plain object with a recording context behind `getContext`.
 */
export interface GlSurface {
    width: number;
    height: number;
    getContext(id: 'webgl2', attributes?: WebGLContextAttributes): WebGL2RenderingContext | null;
    addEventListener?(type: string, listener: (event: Event) => void): void;
    removeEventListener?(type: string, listener: (event: Event) => void): void;
}
/**
 * One WebGL2 context, its program and its buffers, shared by every backend
 * built for the same surface factory. Reference counted by mounted backends
 * so the drawing buffer is given back once the last chart is destroyed; the
 * context itself is kept, because a canvas whose context has been lost on
 * purpose hands back that same lost context on the next `getContext`.
 */
export declare class GlDevice {
    readonly colors: ColorCache;
    private readonly _createSurface;
    private _surface;
    private _gl;
    private _program;
    private _vao;
    private _vbo;
    private _ibo;
    private _indexCapacity;
    private _refs;
    private _lost;
    private _probed;
    private _onLost;
    private _onRestored;
    constructor(createSurface?: () => GlSurface | null);
    /** Whether a WebGL2 context exists or can be created. Probes at most once. */
    get available(): boolean;
    /** True between a context loss and its restoration: frames go through 2D meanwhile. */
    get lost(): boolean;
    get surface(): GlSurface | null;
    get refs(): number;
    get gl(): WebGL2RenderingContext | null;
    acquire(): boolean;
    release(): void;
    /** Grow the surface to hold a pane of this bitmap size. Never shrinks while in use. */
    ensureSize(widthPx: number, heightPx: number): void;
    /**
     * Draw a batch into the top-left `widthPx` by `heightPx` of the surface,
     * cleared first. Returns false when the context is lost or absent, in
     * which case nothing was drawn and the caller must not blit.
     */
    render(batch: VertexBatch, widthPx: number, heightPx: number): boolean;
    /** Program, buffers and fixed state, built once per context (and again after a restore). */
    private _setup;
}
/** The page-wide device every default backend shares. */
export declare function sharedGlDevice(): GlDevice;
/** Whether this device can run the WebGL2 backend. Probes once and remembers. */
export declare function isWebGL2Supported(): boolean;
export declare class WebGL2Backend implements IRenderBackend {
    readonly kind = "webgl2";
    readonly device: GlDevice;
    private readonly _batch;
    private _canvas;
    private _ctx;
    private _widthPx;
    private _heightPx;
    /** Whether `mount` took a reference on the device, so `destroy` gives back exactly that. */
    private _acquired;
    /** Set at `beginFrame` when the GPU is unavailable: the whole frame goes through 2D. */
    private _frame2d;
    /** Colour lookup bound to this pane's 2D context for the strings the parser cannot read. */
    private readonly _color;
    private readonly _normalise;
    constructor(device?: GlDevice);
    /** The batch under construction, for tests that check what a series emits. */
    get batch(): VertexBatch;
    mount(canvas: HTMLCanvasElement, ctx2d: CanvasRenderingContext2D | null): void;
    /** The pane sized its own canvas already; only the shared surface has to keep up. */
    resize(widthPx: number, heightPx: number, dpr: number): void;
    /** The 2D backend's clear (which is `CanvasLayer.clearBitmap`), plus an empty batch. */
    beginFrame(clear: boolean): void;
    drawSeries(entry: RendererEntry, items: readonly DrawItem[], priceToY: (price: number) => number, barSpacing: number, dpr: number, style: SeriesStyle, rc: SeriesRenderContext): void;
    endFrame(): void;
    overlay2d(): CanvasRenderingContext2D | null;
    destroy(): void;
    /**
     * Render the batch and blit it into the base canvas. The blit is drawn
     * under whatever transform and clip the pane has in force, which is the
     * plot's, so the surface lands exactly where the series would have been
     * painted directly. A batch with nothing in it costs no GPU work at all.
     */
    private _flush;
}
/**
 * The `webgl2` factory: a backend on the shared device, or null when this
 * device has no WebGL2, in which case the chart takes the 2D backend.
 */
export declare function createWebGL2Backend(device?: GlDevice): IRenderBackend | null;
/**
 * Register the factory under `webgl2`, so `renderer: 'auto'` picks it up
 * and `renderer: 'webgl2'` stops throwing. Not a side effect of importing
 * this module: registering changes what every chart on the page gets from
 * `'auto'`, and that is a decision for the host or the tier entry to make.
 */
export declare function registerWebGL2Backend(device?: GlDevice): void;
