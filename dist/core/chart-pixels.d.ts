import type { Chart } from './chart.js';
import type { Pane } from './pane.js';
/**
 * The slice of the chart the observation reads and drives. The chart itself is
 * the host: each member carries the name and the type of the chart's own, so
 * the moved code reads as it did in chart.ts, and a member the chart renames
 * or retypes fails to compile here.
 */
export interface PixelsHost {
    readonly _destroyed: Chart['_destroyed'];
    readonly _destroying: Chart['_destroying'];
    readonly _panes: Chart['_panes'];
    readonly _container: Chart['_container'];
    readonly _doc: Chart['_doc'];
    readonly _layoutRatio: Chart['_layoutRatio'];
    /** The chart's own listener functions, added here and removed here by identity. */
    readonly _onPixelRatio: Chart['_onPixelRatio'];
    readonly _checkPixelRatio: Chart['_checkPixelRatio'];
    /** The chart's other collaborators, whose methods this code calls directly. */
    readonly _layout: Chart['_layout'];
    applySize: Chart['applySize'];
    _paintNow: Chart['_paintNow'];
    invalidate: Chart['invalidate'];
    _pixelRatio: Chart['_pixelRatio'];
}
export declare class ChartPixels {
    private readonly _host;
    _resizeObserver: ResizeObserver | null;
    /** Watches the canvases' device-pixel boxes, where the browser reports them. */
    _deviceObserver: ResizeObserver | null;
    /** Matches the device pixel ratio the canvases were last sized at; made again on every change. */
    private _ratioQuery;
    /** The window whose `resize` also re-checks the ratio. */
    private _ratioView;
    constructor(host: PixelsHost);
    _observeSize(): void;
    /** Start or stop reading a pane's canvases' device-pixel boxes. */
    _observeCanvases(pane: Pane, on: boolean): void;
    /**
     * Give each canvas the backing store the browser says its box covers. A
     * canvas that starts part way into a device pixel is snapped to one pixel
     * more or fewer than `media x dpr`, and a store one pixel off is stretched
     * over the box, blurring every line on it.
     */
    private _onDevicePixels;
    private _canvasLayerOf;
    /** The window the chart's document shows in, or null outside a browser. */
    private _view;
    /**
     * Follow the device pixel ratio. It changes with no box changing size when
     * the window moves to a screen of another density, and no size observer
     * hears of that, so the canvases would stay at the old ratio, stretched and
     * blurred. A resolution query matches the one ratio it was made for, so
     * each change makes a new one for the ratio now in force.
     *
     * The window's `resize` is heard too: a zoom fires it, and it is the one
     * signal left in a browser whose query list takes no change listener. It
     * costs a comparison when the ratio has not moved.
     */
    _watchPixelRatio(): void;
    _unwatchPixelRatio(): void;
    _onPixelRatio(): void;
    /** Size the canvases again if the ratio is no longer the one they were sized at. */
    _checkPixelRatio(): void;
}
