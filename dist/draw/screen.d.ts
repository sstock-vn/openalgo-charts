/**
 * Every conversion the drawing controller makes between data space and the
 * screen: an anchor to pixels and back, a move by a screen distance, the 45
 * degree lock, the pointer samples of a stroke, and the fractions a drawing
 * pinned to the viewport stores. Kept apart from the controller so that the
 * controller holds the model and the gestures, and this holds the arithmetic
 * they share, all of it reading the chart through the same optional methods
 * of `DrawingChartHost`, each of which a host may lack.
 */
import type { PlotRect } from '../index.js';
import type { Drawing, DrawingPatch, DrawingPoint, DrawingTool, ScreenPoint, ViewportPoint } from './types.js';
import type { DrawingChartHost } from './controller-types.js';
/** The pane-local price projection a chart pane carries, in media px. */
export interface PaneProjection {
    priceToY(price: number): number;
    yToPrice(y: number): number;
}
/** One coalesced pointer position: container x, pane-local y, pressure. */
export interface PointerSample {
    x: number;
    y: number;
    pressure?: number;
}
export declare class DrawingScreen {
    private readonly _chart;
    constructor(chart: DrawingChartHost);
    /**
     * Bar spacing in seconds, read from the last gap in the data. A one-bar chart
     * has no gap to read, so fall back to a minute rather than answering zero and
     * producing zero-width defaults and invisible paste offsets.
     */
    barSeconds(): number;
    /**
     * Move a price down the screen by `px`. Done per anchor rather than as one
     * price delta so the move is a rigid *screen* translation, which is what the
     * eye expects and what keeps a shape's proportions on a log scale.
     */
    offsetPrice(price: number, paneIndex: number, px: number): number;
    /** The time `by` bars along from the bar nearest `time`, or NaN when the host's data layer cannot project. */
    private _barTimeAt;
    /**
     * The time of the bar nearest `time`, or past the last bar the nearest
     * projected slot. A host whose data layer cannot project answers `time`.
     */
    barTime(time: number): number;
    /**
     * Anchor `index` of a `toolId` drawing where its tool lands it
     * (`DrawingTool.landAnchor`), given the anchors before it; `point` as it
     * is when the tool has no hook or a point cannot be mapped.
     */
    landAnchor(toolId: string, index: number, point: DrawingPoint, before: readonly DrawingPoint[], paneIndex: number): DrawingPoint;
    /** The pane's price step (its readout scale's `minMove`), or undefined when it declares none or the host shows no panes. */
    tickSize(paneIndex: number): number | undefined;
    /**
     * One nudge of an anchor: `dx` right and `dy` down in px, or with `byTick`
     * one bar along and one price step up or down in the direction they give.
     */
    nudgePoint(p: DrawingPoint, paneIndex: number, dx: number, dy: number, byTick: boolean): DrawingPoint;
    /** Move a time right along the screen by `px`. */
    offsetTime(time: number, px: number): number;
    /** How far down the screen `to` is from `from` on one pane, in media px. */
    pixelDelta(from: number, to: number, paneIndex: number): number;
    /** An anchor in container media px, or null on a host without the mapping. */
    toPixel(p: DrawingPoint, paneIndex: number): ScreenPoint | null;
    /** The inverse of `toPixel`. */
    fromPixel(at: ScreenPoint, paneIndex: number): DrawingPoint | null;
    /**
     * `free` projected onto the nearest 45 degree ray from `anchor`, all in
     * screen space: the angle the eye reads is the one on the canvas, and a log
     * scale or a tall pane would make a data-space angle anything but. The
     * projection rather than a rotation, so a level line still ends under the
     * pointer's x and a vertical one under its y; only the stray axis is
     * dropped. Null when the host cannot map pixels, or the two coincide.
     *
     * With `onBars` the end's time lands on the nearest bar and its price is
     * read off the same ray at that bar's x, so the angle stays exact: snapping
     * the time after the lock moved the end sideways and bent it by a degree.
     * Since 2.7.5.
     */
    lockAngle(anchor: DrawingPoint, free: DrawingPoint, paneIndex: number, onBars?: boolean): DrawingPoint | null;
    /** `end` moved to the nearest bar's time and back onto the ray from `a` along (ux, uy). */
    private _onRay;
    /**
     * The positions a pressed move passed through, as anchors, ending on the
     * move's own point. The samples carry pixels (container x, pane-local y);
     * the payload's point is the same position in its own space, so the gap
     * between the two is the pane's offset, and each sample maps back through
     * the host's converters. A host without them, or a payload without
     * samples, inks the one point the move reports.
     */
    coalesced(p: {
        point?: {
            x: number;
            y: number;
        } | null;
        samples?: PointerSample[];
        pressure?: number;
    }, last: DrawingPoint, paneIndex: number): DrawingPoint[];
    /** A pressure worth storing: finite, and not the mouse's stand-in. */
    pressureOf(pressure: number | undefined): {
        pressure?: number;
    };
    /**
     * A stroke thinned in screen space, since the tolerance is a pixel one. A
     * host that cannot map to pixels keeps every sample.
     */
    thinStroke(pts: DrawingPoint[], paneIndex: number): DrawingPoint[];
    /** A pane's price projection, when the host exposes one. */
    pane(paneIndex: number): PaneProjection | null;
    /**
     * Where a pane's plot is and how big, or null when it has none on screen
     * (folded to a strip, or hidden behind a maximized pane): a fraction of
     * either would be a fraction of nothing. It needs a pane projection too,
     * since every gesture reads its y back through one.
     */
    plotFrame(paneIndex: number): PlotRect | null;
    /**
     * A gesture's position on its pane's plot, in media px. y reads the price
     * back through the pane's readout scale, the exact inverse of how the chart
     * read it; x is the pointer's container x less the plot's left edge, or,
     * for a payload without one, the time through the time axis.
     */
    gesturePlot(p: {
        time: number;
        price: number;
        point?: {
            x: number;
        } | null;
    }, paneIndex: number): ScreenPoint | null;
    /**
     * Where a drag was pressed, on its pane's plot. Read from the press's time
     * and price when the chart reports them, so the first move is measured from
     * the press and not from itself; a chart with fewer than two bars has no
     * time axis to read a position back from, so it measures from the first move.
     */
    dragOrigin(p: {
        time: number;
        price: number;
        paneIndex: number;
        point?: {
            x: number;
        } | null;
        fromTime?: number;
        fromPrice?: number;
    }): ScreenPoint | null;
    /**
     * Data anchors as fractions of their pane's plot at the view on screen, or
     * null when it has none. What is on screen stays where it is; a drawing part
     * way or wholly off the plot comes onto it, since once pinned no pan could
     * bring it back. One that fits moves in whole. One wider or taller than the
     * plot is cut to it on that axis instead, so every handle of a pinned box
     * is on screen to be grabbed.
     */
    toViewport(points: readonly DrawingPoint[], paneIndex: number, d: Drawing): ViewportPoint[] | null;
    /**
     * The inverse of `toViewport`: fractions back to time and price at the view
     * on screen, from where the drawing is painted, so it does not move.
     */
    fromViewport(points: readonly ViewportPoint[], paneIndex: number, d: Drawing): DrawingPoint[] | null;
    /**
     * Anchors in plot px as the fractions a pinned drawing stores, moved first
     * so its box lies inside the plot. Every gesture ends here, so what is
     * stored is what is painted, and no drag can leave the box where the
     * pointer cannot reach it.
     */
    pinPlot(d: Drawing, pts: readonly ScreenPoint[], frame: PlotRect): ViewportPoint[];
    /**
     * Pinned anchors moved by a screen distance in media px, from where the
     * drawing is painted rather than from what it stores: a note the layer
     * holds in from a stored place off the plot (a host's value, a larger
     * chart) moves at once, with no dead travel before it starts.
     */
    shiftPinned(d: Drawing, points: readonly ViewportPoint[], dxPx: number, dyPx: number, frame: PlotRect): ViewportPoint[];
    /**
     * Let a tool turn the clicked anchors into its full set (the position tools
     * build a 1:1 box off one click) on `pane`. Identity for tools without the hook.
     */
    expand(tool: DrawingTool, clicked: DrawingPoint[], pane: number): DrawingPoint[];
    /**
     * A patch as it applies to `d`. A change of space comes out complete, with
     * the anchors of the new space (converted at the view on screen unless the
     * patch gives them), or is left out when it cannot be made; anchors of the
     * space the drawing will not be in are left out too, so one drawing never
     * carries two positions.
     */
    spacePatch(d: Drawing, patch: DrawingPatch): DrawingPatch;
}
