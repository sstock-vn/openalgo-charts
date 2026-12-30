/**
 * Invalidation model (ARCHITECTURE.md §3.2).
 *
 * A single global level is too coarse for multi-pane indicators and trade
 * overlays, so the mask carries a **global level + a per-pane map**. Multiple
 * invalidations within one frame raise the same mask, each level only ever
 * going up. It also keeps a queue of time-scale operations that nothing in the
 * chart reads, deprecated with the methods that fill and fold it (see
 * {@link TimeScaleOp}).
 */
/** How much of a pane (or the whole chart) must be repainted this frame. */
export declare const InvalidationLevel: {
    /** Nothing to do. */
    readonly None: 0;
    /** Repaint only the top (overlay) canvas: the crosshair and the top-layer primitives. */
    readonly Cursor: 1;
    /** Repaint the base canvas at the current scales: series moved or changed, no rescale. */
    readonly Light: 2;
    /** Recompute scales/ticks then repaint everything. */
    readonly Full: 3;
};
export type InvalidationLevel = (typeof InvalidationLevel)[keyof typeof InvalidationLevel];
/** Per-pane invalidation entry. `autoScale` requests a price-axis rescale. */
export interface PaneInvalidation {
    level: InvalidationLevel;
    autoScale: boolean;
}
/**
 * Discrete time-scale operations a mask can queue, kept for compatibility.
 * The mask queues and merges them, and the chart never reads the queue: pan,
 * zoom, fit and reset change the shared time scale directly, and the kinetic
 * and wheel-zoom glides are stepped at the top of the render loop's frame
 * (ARCHITECTURE.md §3.2).
 *
 * @deprecated Removed in 3.0.0. A queued operation does nothing; change the time scale directly with
 * `chart.timeScale`, `chart.fitContent` or `chart.setVisibleLogicalRange`.
 */
export type TimeScaleOp = {
    type: 'fitContent';
} | {
    type: 'applyBarSpacing';
    value: number;
} | {
    type: 'applyRightOffset';
    value: number;
} | {
    type: 'reset';
};
export declare class InvalidateMask {
    private _globalLevel;
    private readonly _panes;
    private _timeScaleOps;
    constructor(globalLevel?: InvalidationLevel);
    get globalLevel(): InvalidationLevel;
    /** Raise the chart-wide level (monotonic: it only ever increases). */
    invalidateGlobal(level: InvalidationLevel): void;
    /** Raise a single pane's level without touching the others. */
    invalidatePane(paneIndex: number, invalidation: PaneInvalidation): void;
    paneInvalidation(paneIndex: number): PaneInvalidation | undefined;
    panes(): ReadonlyMap<number, PaneInvalidation>;
    /**
     * Queue an operation. The chart never reads the queue; see {@link TimeScaleOp}.
     *
     * @deprecated Removed in 3.0.0. The operation does nothing; change the time scale directly.
     */
    addTimeScaleOp(op: TimeScaleOp): void;
    /**
     * The operations queued so far, which nothing in the chart reads.
     *
     * @deprecated Removed in 3.0.0 with {@link TimeScaleOp}.
     */
    timeScaleOps(): readonly TimeScaleOp[];
    isEmpty(): boolean;
    /**
     * Fold another mask into this one.
     *
     * @deprecated Removed in 3.0.0. The chart raises one mask per frame and never folds two, and a
     * host holds only the mask `chart.invalidate` hands it; raise levels on that one.
     */
    merge(other: InvalidateMask): void;
}
