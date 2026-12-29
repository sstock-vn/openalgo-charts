export interface LogicalRange {
    from: number;
    to: number;
}
export interface TimeScaleOptions {
    barSpacing: number;
    minBarSpacing: number;
    maxBarSpacing: number;
    /** Empty bars of space kept to the right of the latest bar. */
    rightOffset: number;
    /**
     * Bars of the data a pan, a zoom or an explicit range keeps in view. With 0
     * (the default) the view may leave the data altogether, which reads as an
     * empty chart with no dates, no prices and no way back but a reset; a saved
     * view taken there comes back empty after a reload too.
     */
    minVisibleBars: number;
}
export declare const DEFAULT_TIME_SCALE_OPTIONS: TimeScaleOptions;
export declare class TimeScale {
    private _barSpacing;
    private _rightOffset;
    /** The host's configured gap, which a fit returns to; a pan moves `_rightOffset` only. */
    private readonly _fitRightOffset;
    private readonly _minBarSpacing;
    private readonly _maxBarSpacing;
    private readonly _minVisibleBars;
    private _width;
    private _baseIndex;
    constructor(options?: Partial<TimeScaleOptions>);
    setWidth(width: number): void;
    get width(): number;
    get barSpacing(): number;
    setBarSpacing(value: number): void;
    /** Bound a pending zoom target without changing the displayed viewport. */
    constrainBarSpacing(value: number): number;
    get rightOffset(): number;
    /** The gap after the latest bar the chart opens with, in bars. */
    get fitRightOffset(): number;
    setRightOffset(value: number): void;
    /**
     * `offset` moved just enough that `minVisibleBars` of the data stay in view:
     * the newest ones inside the left edge, the oldest inside the right. When
     * both cannot hold (fewer bars than that), the newest win.
     */
    private _held;
    /** Logical index of the latest bar; the right edge anchors to baseIndex+rightOffset. */
    setBaseIndex(index: number): void;
    private _rightEdgeIndex;
    /** Logical index to x (media px), bar center. */
    indexToX(index: number): number;
    /** x (media px) to fractional logical index. */
    xToIndex(x: number): number;
    /** Currently visible logical index range (fractional, unclamped to data). */
    visibleRange(): LogicalRange;
    /** Alias of `visibleRange()` for naming parity with common charting APIs. */
    getVisibleLogicalRange(): LogicalRange;
    /**
     * Set the visible logical range (best effort): pick a bar spacing so the span
     * fills the width and anchor the right edge at `range.to`. Bar spacing is
     * clamped to [min,max], so an extreme span lands at the nearest zoom. Fires the
     * change handler so a host that mutates the scale directly still repaints.
     */
    setVisibleLogicalRange(range: LogicalRange): void;
    /** Fired after changed navigation or any valid explicit range request; layout/data setters stay silent. */
    setChangeHandler(fn: ((before: LogicalRange) => void) | null): void;
    private _onChange;
    private _notifyChange;
    /**
     * Pan by a pixel delta. Positive `dx` drags chart content to the right
     * (revealing older bars), matching a natural left-button drag.
     */
    scrollByPixels(dx: number): void;
    /**
     * Zoom around an anchor x (the cursor): change bar spacing by `factor`
     * while keeping whatever logical index sits under `focusX` pinned there.
     * `factor` > 1 zooms in (wider bars).
     */
    zoomAtX(focusX: number, factor: number): void;
    /** Choose bar spacing so `barCount` bars fit the width, anchored at the right edge. */
    fitContent(barCount: number): void;
}
