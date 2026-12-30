/**
 * A pane is one vertically-stacked drawing region (price pane, volume pane,
 * indicator pane). It owns a base + top canvas (ARCHITECTURE.md §3.1) and a
 * price scale, and renders its series against the shared time scale + DataLayer.
 *
 * The canvas pile, bottom to top, and what lands on each:
 *
 *   base canvas (2D context, z 0): background, grid, the series pass, the
 *     normal-layer primitives, the axis strip (ladder, last-price tag, value
 *     tags, trading pills). Repainted on Light and Full.
 *   top canvas (2D context, z 1): the crosshair and its tags, and the
 *     top-layer primitives (drawings over the series or lifted for a drag,
 *     legends, tables, trading buttons, trade markers). Repainted on Cursor.
 *     Order and position lines are normal-layer price lines on the base canvas.
 *
 * Both canvases are the pane's height. Their backing store is `media x dpr`,
 * or the device-pixel box the browser reports where it reports one
 * (`CanvasLayer.setDeviceSize`), and the chart puts every pane boundary on a
 * device pixel, so neither canvas is ever stretched by a fraction of a pixel.
 * Under the rule between panes (`setSeparator`) they start one CSS pixel down
 * at a whole-number ratio and at the pane's top at a fractional one.
 *
 * A GPU backend adds no canvas to the pile. It rasterises the series pass on
 * one page-wide offscreen surface shared by every pane of every chart and
 * blits the result into the base canvas at `endFrame`, between the grid and
 * the normal-layer primitives, exactly where the 2D backend would have
 * painted them. That is why the grid, the primitives, the axes and the
 * overlay keep painting on 2D contexts whatever the backend is, why
 * `takeScreenshot` and the export still read `base.element`, and why a
 * browser's cap on live WebGL contexts never limits how many panes a page
 * can show.
 */
import { CanvasLayer } from './canvas.js';
import { PriceScale } from '../scale/price-scale.js';
import { type TimeScale } from '../scale/time-scale.js';
import { type DataLayer } from '../model/data-layer.js';
import type { SeriesRecord, PriceScaleId } from '../model/series.js';
import type { PriceScaleState } from '../model/chart-state.js';
import { type PriceAxisPlacement, type PriceAxisSide, type PriceAxisSlot } from '../model/price-axis-layout.js';
import { type CanvasOptions } from '../render/grid.js';
import type { TimeLabelFrame } from '../scale/time-marks.js';
import { type TickMarkType, type SessionClockOptions, type BarCountdownOptions } from '../render/axis.js';
import { type ValueTagOptions } from './pane-value-tags.js';
import type { AxisMarks, IPrimitive, PrimitiveHit, PrimitiveHost } from '../primitives/primitive.js';
import { type IRenderBackend, type RendererFallbackReason } from '../render/backend.js';
import type { ChartTheme } from '../theme.js';
export interface PaneRenderContext {
    timeScale: TimeScale;
    dataLayer: DataLayer;
    /** Restrict the primary series' scale, wherever that series is placed. */
    priceOnlyAutoScale?: boolean;
    primaryDataId?: SeriesRecord['dataId'] | undefined;
    dpr: number;
    priceAxisWidth: number;
    /** Left inset (px) reserved chart-wide for a left price axis; 0/absent when none. */
    leftAxisWidth?: number;
    /** Width of one price column; omitted preserves the legacy single-column layout. */
    axisColumnWidth?: number;
    /** Empty panes show the default column only when the whole chart has no scale users. */
    emptyPriceAxis?: boolean;
    timeAxisHeight: number;
    /** Every pane's axis marks, read by the bottom pane for the time strip it paints. */
    axisTimeMarks?: (own: AxisMarks[]) => AxisMarks[];
    /** Only the bottom pane draws the time axis. */
    showTimeAxis: boolean;
    /**
     * The pane is folded to its header strip: its legend rows draw and answer
     * the pointer, and the time axis when it is the bottom pane. Series, grid,
     * price axes and every other primitive keep their data and state but
     * neither paint nor hit-test until it opens again.
     */
    collapsed?: boolean;
    /** No legend row paints or answers the pointer (`ChartOptions.legendHiddenWhileMeasuring`). */
    legendsHidden?: boolean;
    /**
     * Draw one OHLC-preserving stick per device-pixel column once bars are
     * narrower than a column (§4.4); false draws every bar at every zoom.
     */
    conflate: boolean;
    /** Columns this many sticks wide (1 = one stick, the default; higher = coarser). */
    conflationFactor: number;
    /** Active palette: drives chrome, series defaults, and trade colors. */
    theme: ChartTheme;
    /** Draw the vertical (time) grid lines. */
    showVertGrid: boolean;
    /** Draw the horizontal (price) grid lines. */
    showHorzGrid: boolean;
    /**
     * The settings dialog's Canvas block (grid, crosshair, scales, margins).
     * Named `canvasOptions` rather than `canvas` so it is never mistaken for the
     * canvas element. Every field is an override: unset falls back to the theme.
     */
    canvasOptions?: CanvasOptions;
    /** Optional custom time label formatter (UTC seconds -> string). Omitted, labels follow `timezone`. */
    timeFormatter?: ((utcSeconds: number, tickMark?: TickMarkType) => string) | undefined;
    /**
     * IANA zone the time axis and crosshair label in. Absent means the shipped
     * default ('Asia/Kolkata'); an explicit `timeFormatter` outranks it, because a
     * host that formats its own labels has already decided the question.
     */
    timezone?: string;
    /** The corner clock between the two axis strips. Absent draws nothing. */
    sessionClock?: SessionClockOptions | undefined;
    /**
     * The countdown row inside the last-price tag. Absent leaves the tag the one
     * line it has always been.
     */
    barCountdown?: BarCountdownOptions | undefined;
    /** The time axis's ranked labels; absent, the strided ones. */
    timeLabels?: TimeLabelFrame | undefined;
    /** The price axes are blank: there is no bar to quote (`AxisChromeOptions.blankWhenEmpty`). */
    blankAxes?: boolean;
    /** How the other series' value tags are coloured and what happens where they meet. */
    valueTags?: ValueTagOptions | undefined;
    /** The charted symbol, when the host published one. */
    symbol?: string | undefined;
    /** externalId of the primitive under the pointer (hover visual state). */
    hoverId?: string | null;
    hoverKey?: string | null;
    /** externalId of the line currently being dragged (active visual state). */
    dragId?: string | null;
    /**
     * Fill the pane with the theme background before anything else. Absent means
     * yes, which is every on-screen frame; the vector export turns it off for a
     * document that is meant to sit on the host's own page.
     */
    paintBackground?: boolean;
    /**
     * The series a series-band entry ('source:primary', 'indicator:<id>') paints
     * last on this pane, or undefined when it has none here. A primitive placed
     * above that entry paints right after it.
     */
    stackSlot?(entry: string): SeriesRecord | undefined;
}
export declare class Pane {
    readonly element: HTMLElement;
    readonly base: CanvasLayer;
    readonly top: CanvasLayer;
    /** The rule over the pane's top edge, shown on every pane but the one against the chart's top. */
    private readonly _separator;
    /**
     * What paints this pane's series onto `base`. Everything else on that canvas
     * (background, grid, axes, primitives) the pane draws itself on the 2D
     * context the backend hands back, so a GPU backend only has to own the one
     * pass that is worth moving. Replaced through `setBackend` when the chart
     * falls back to 2D for the session.
     */
    private _backend;
    private _rightScale;
    /** Extra scales created on demand: left axis and a hidden overlay (volume). */
    private _leftScale;
    private readonly _overlayScales;
    private readonly _axisLayout;
    /**
     * Scales whose price-per-bar ratio is pinned, with the geometry the ratio was
     * last held against. A lock stores that geometry rather than a number,
     * because the ratio lives in the scale's *transformed* span (log prices are
     * not linear in price) and only the scale itself can measure that. Every
     * later change in bar spacing or pane height is answered by the opposite
     * change in the visible span, which needs no such measurement.
     */
    private readonly _ratioLocks;
    /** Relative height weight within the chart (price=1, volume≈0.3). */
    weight: number;
    private readonly _series;
    private readonly _primitives;
    private readonly _primitiveScales;
    /** Primitives painted inside the series band, each with the entry it sits directly above. */
    private readonly _stackAbove;
    /**
     * The chart's price source when it is on this pane. It is the instrument the
     * readout, the last-price line and the rebasing modes describe wherever it
     * paints: moved over a study it is no longer the first series here.
     */
    private _source;
    private _destroyed;
    private _width;
    private _height;
    /** Each series' draw items, reused from frame to frame (src/render/draw-items.ts). */
    private readonly _drawItems;
    /** Hit boxes of the primitives that declare one, kept while nothing they follow changes (src/render/hit-boxes.ts). */
    private readonly _hitBoxes;
    /** Bumped by every change on this pane that can move a primitive's context: series, scales, axes, primitives. */
    private _hitEpoch;
    /**
     * `backend` defaults to the 2D one so a pane built on its own (tests, a host
     * composing panes by hand) paints the way it always has; the chart passes
     * whatever its `renderer` option resolved to.
     */
    constructor(doc: Document, backend?: IRenderBackend);
    get backend(): IRenderBackend;
    /**
     * Swap the backend for the rest of the session: the old one releases its
     * resources, the new one takes the base canvas and its context and is told
     * the current size, so it is ready for the very next frame. The chart calls
     * this for every pane at once when a GPU backend degrades, so a chart never
     * paints half its panes one way and half the other.
     */
    setBackend(next: IRenderBackend): void;
    /**
     * Why the backend is painting through its 2D fallback rather than the path
     * it was chosen for, or null. Read by the chart after each frame; the
     * answer is a property of the device, so it is the same for every pane
     * sharing it.
     */
    get backendDegradation(): RendererFallbackReason | null;
    /**
     * The 'right' scale: the pane's primary axis, and the one a series maps to
     * unless it names another. A getter over a field rather than a plain readonly
     * property because `moveSeriesScale` swaps the two side scales, and the range,
     * mode, margins, tick size and formatter all belong to the axis being moved.
     */
    get priceScale(): PriceScale;
    addSeries(record: SeriesRecord): void;
    /** The PriceScale for a scale id, creating the left/overlay scale on first use. */
    private _scaleFor;
    /**
     * The scale for an id, created if this pane has never used it. A host acting
     * on one axis (a price-axis menu) needs the scale a side *would* use, not
     * only the ones series happen to occupy. Unused scales retain their settings,
     * while axis labels and columns follow the series that use them.
     */
    scaleFor(id: PriceScaleId): PriceScale;
    /** True when a series or explicitly bound primitive uses the named scale. */
    usesScale(id: PriceScaleId): boolean;
    axisPlacement(id: PriceScaleId): PriceAxisPlacement;
    setAxisPlacement(id: PriceScaleId, side: PriceAxisSide, order?: number): boolean;
    restoreAxisPlacements(saved: ReadonlyMap<PriceScaleId, PriceAxisPlacement>): void;
    private _retainPlacedScales;
    /** Active columns, nearest the plot first on each side. Vacant scales keep their rank. */
    visibleAxes(emptyPriceAxis?: boolean): readonly {
        scaleId: PriceScaleId;
        side: 'left' | 'right';
        order: number;
    }[];
    /**
     * Column x positions relative to the plot, shared by rendering and chart input.
     * A collapsed pane and a blank axis have none: no ladder is drawn, so no axis gesture may land on it.
     */
    axisSlots(ctx: PaneRenderContext): readonly PriceAxisSlot[];
    /**
     * Move every series and bound primitive on one side to the other, axis and all.
     *
     * The two scale objects are swapped rather than their state copied across:
     * the range, mode, margins, tick size and any custom formatter are all
     * properties of the axis being moved, and copying would have to enumerate
     * every one of them (and gain a field each time one is added). What is left
     * behind carries nothing, so it is reset: keeping its range would label the
     * vacated strip with a ladder for prices that are no longer on that side.
     *
     * Refuses when the target side already carries series or bound primitives.
     * One side draws one axis, so a move onto an occupied side could only mean stacking two ladders
     * in one strip or silently sending the sitting tenant the other way, and
     * neither is what "move this axis to the left" asks for.
     */
    moveSeriesScale(from: 'right' | 'left', to: 'right' | 'left'): boolean;
    /** Whether this scale's price-per-bar ratio is currently pinned. */
    ratioLocked(id: PriceScaleId): boolean;
    /**
     * Pin (or release) the price-per-bar ratio of one scale, against the geometry
     * in force right now. A locked scale is manual by definition: autoscaling it
     * would re-fit the data every frame and undo the ratio being held.
     *
     * Locking a scale nothing has measured does nothing: there is no ratio to
     * hold yet, and switching it to manual would strand it on the 0..1
     * placeholder with nothing left to measure it. Returns whether the scale
     * ended up in the state asked for; releasing always succeeds.
     */
    setRatioLock(id: PriceScaleId, on: boolean, barSpacing: number, plotHeight: number): boolean;
    /** Release every ratio lock on this pane (resetting the view drops them). */
    clearRatioLocks(): void;
    /** The price scale a series maps to (for the series handle's `priceScale()`). */
    scaleOf(record: SeriesRecord): PriceScale;
    /**
     * Every scale this pane has actually created. The left and overlay scales are
     * built on demand, so a caller applying a pane-wide setting (plot margins,
     * label precision) needs the live set rather than all three ids.
     */
    scales(): PriceScale[];
    /** Detached scale configuration, excluding data baselines and runtime formatters. */
    scaleStates(): Partial<Record<PriceScaleId, PriceScaleState>>;
    /**
     * Scales configured with a visible column, including temporarily vacant ones.
     * Hidden overlays are deliberately excluded from chart-wide axis settings.
     *
     * That scale is positioned by whoever created it and by nobody else. A volume
     * histogram sitting in the bottom fifth of the price pane is an overlay with
     * `marginTop: 0.82`, and a chart-wide plot-margin change that swept it up
     * with the visible axes replaced that 0.82 with the dialog's number: the bars
     * grew to fill most of the pane, and putting the dialog back where it started
     * wrote 0.1, not the 0.82 nobody had recorded. Destructive and unrecoverable,
     * from a control that only claims to move the plot inside its own axes.
     */
    axisScales(): PriceScale[];
    /** True when a series or explicitly bound primitive uses the left axis. */
    hasLeftScale(): boolean;
    /** Remove a series record if present; returns true if it was found. */
    removeSeries(record: SeriesRecord): boolean;
    series(): readonly SeriesRecord[];
    /** Reorder a subset of series without disturbing unrelated sources. */
    reorderSeries(ordered: readonly SeriesRecord[]): void;
    /** Name the chart's price source on this pane, or null when it is elsewhere or gone. */
    setSourceSeries(record: SeriesRecord | null): void;
    /** The price source when it shows a price here, else undefined. */
    private _shownSource;
    /** Move one series to just before `before`, or to the end for null: the price source taking its place. */
    moveSeries(record: SeriesRecord, before: SeriesRecord | null): void;
    /** Reorder owned visuals within each renderer layer. */
    reorderPrimitives(ordered: readonly IPrimitive[]): void;
    /** Transfer ownership without ending an attached primitive's lifetime. */
    transferPrimitive(primitive: IPrimitive, target: Pane): boolean;
    /**
     * Paint an attached primitive in the series band, directly above the entry
     * `above` names, instead of in its own z-order band; null puts it back. An
     * entry with no series on this pane leaves it in its own band.
     */
    setPrimitiveStackAbove(primitive: IPrimitive, above: string | null): boolean;
    /** The entry a primitive is placed above, or null for one in its own band. */
    primitiveStackAbove(primitive: IPrimitive): string | null;
    /**
     * The placed primitives this frame can honour, keyed by the series each
     * paints right after, or null when there are none (the common case, which
     * then costs nothing).
     */
    private _slotted;
    /**
     * Whether `primitive` paints under `record`: in the band behind the series,
     * or in the series band after an earlier series. The chart asks when a
     * drawing and a series are both under the pointer, so the one painted on top
     * takes the context menu.
     */
    paintsBelowSeries(primitive: IPrimitive, record: SeriesRecord, ctx: PaneRenderContext): boolean;
    /**
     * Bind an attached primitive without detaching it. Null restores the right scale.
     * The owner schedules layout and repaint after finishing its resource transaction.
     */
    bindPrimitiveScale(primitive: IPrimitive, scaleId: PriceScaleId | null): boolean;
    /** Explicit binding, or null for an unbound or unavailable primitive. */
    primitiveScaleId(primitive: IPrimitive): PriceScaleId | null;
    /** Primitives attached to this pane, in draw order. */
    primitives(): readonly IPrimitive[];
    addPrimitive(primitive: IPrimitive, host: PrimitiveHost): void;
    /** Whether this pane currently holds `primitive`. */
    hasPrimitive(primitive: IPrimitive): boolean;
    /** Remove a primitive if present; returns true if it was found. */
    removePrimitive(primitive: IPrimitive): boolean;
    /** Detach every primitive (lifecycle cleanup) and remove the pane element. */
    destroy(): void;
    private _primitiveContext;
    private _boundPrimitiveContext;
    /** What a frame draws and the pointer can reach: only the legend rows of a collapsed pane. */
    private _live;
    /**
     * Topmost primitive hit at media-px (x,y) relative to this pane's plot.
     * `except` is left out, for the chart's corner mark, which yields to
     * anything else at the point.
     *
     * What paints over the series (the overlay band and the front) beats what
     * paints with or behind it (a drawing or a primitive placed in the series
     * band, a drawing sent behind the series, a bottom primitive), whatever the
     * distance: a box under an order line gives the press to the line, as the
     * eye does. On either side the nearest wins, then the one painted later in
     * band order, as `bestHit` ranks them. A hit painted by a primitive placed
     * in the series band names it (`paintedBy`), so the chart can rank it
     * against a series painted over it too.
     *
     * Two things keep a pointer move from asking every primitive. One that
     * declares a hit box is skipped when the point is outside it; the boxes are
     * kept while nothing they depend on changes (`_checkHitBoxes`). And the
     * walk stops at an exact hit in the front band, which nothing after it can
     * outrank: a later primitive would need a smaller distance than zero or a
     * band above the front one, and the order the walk visits primitives in
     * only ever breaks exact ties, which the first hit wins.
     */
    hitTestPrimitives(x: number, y: number, ctx: PaneRenderContext, except?: IPrimitive | null): PrimitiveHit | null;
    /** After an on-screen paint: what the pane shows now is what the key describes (src/render/hit-boxes.ts). */
    private _paintedHitBoxes;
    /**
     * Read the key the kept hit boxes are checked against: what a primitive's
     * render context can map with (the time scale and the bars' times, every
     * price scale here, the pane's size and axes, the pixel ratio, the readout
     * scale, hover and drag, the theme, the session calendar) and this pane's
     * own count of changes.
     */
    private _checkHitBoxes;
    /**
     * Draw the rule over this pane's top edge in `color` at device pixel ratio
     * `dpr`, or none with a null colour.
     *
     * At a whole-number ratio it is the pane's 1 px top border, with the
     * canvases starting under it: 1 px is whole device pixels there, and it is
     * the layout, and the pane-local y, that every earlier release showed. At a
     * fractional ratio a 1 px border is 1.25 or 1.5 device pixels, which starts
     * the canvases part way into a pixel, and the browser then resamples the
     * whole pane and blends the rule into it. There the rule is a box
     * `hairlineHeight(dpr)` tall, one device pixel, laid over the canvases'
     * first rows, and the canvases start on the pane's own top.
     */
    setSeparator(color: string | null, dpr: number): void;
    resize(width: number, height: number, dpr: number): void;
    /**
     * Lay the pane out at a size without touching its canvases. The vector
     * export paints at a size of the caller's choosing and then puts the live
     * size back; resizing a canvas clears it, so going through `resize` would
     * blank the screen until the next frame.
     */
    setLayoutSize(width: number, height: number): void;
    /**
     * Give every scale on this pane its plot height. Height is a *layout*
     * property, but it used to be set only inside the autoscale pass, so any
     * conversion between y and price before the first paint divided by zero and returned
     * ±Infinity. Layout is when the height is actually known.
     */
    setScaleHeights(plotHeight: number): void;
    private _layout;
    /** Autoscale each active price scale from its own series (independent axes). */
    autoscale(ctx: PaneRenderContext, progress?: number): boolean;
    private _autoscaleScale;
    /**
     * Hold every locked scale's price-per-bar ratio against the geometry it is
     * being painted into. A bar is `barSpacing` px wide and the plot is
     * `plotHeight` px tall, so a fixed ratio means the visible price span moves
     * with height / barSpacing: zoom in on time and the same slope needs fewer
     * prices in view to keep drawing at the same angle.
     */
    private _applyRatioLocks;
    /**
     * Multiply a scale's visible span by `factor` around the middle of the pane,
     * in the scale's own transformed space so a log axis scales by decades rather
     * than by price. Reading the endpoints back through `yToPrice` is what keeps
     * this transform-agnostic: y is linear in transformed space by construction,
     * whichever mode the scale is in.
     */
    private _scaleSpan;
    /** Close of the first visible bar on this scale: the rebasing modes quote against it. */
    private _firstVisibleValue;
    /**
     * Paint background + grid + series + axes on the base canvas, or into
     * `target` when given: the vector export runs this exact pass into a
     * serialising context, so what it produces is the frame and not a
     * re-description of it. Only the pane's own canvas is cleared first; a
     * target starts empty by construction.
     */
    paintBase(ctx: PaneRenderContext, target?: CanvasRenderingContext2D): void;
    /**
     * The series pass of `paintBase`, inside the plot clip: every series at the
     * frame's level of detail, each followed by the primitives slotted above it.
     * It hands back what the axis strips draw afterwards.
     */
    private _paintSeriesPass;
    /** The tick ladder of each axis strip, with the value tags that fit beside the readout tag. */
    private _paintAxisLadders;
    /** Paint into one axis strip, clipped to it, in the coordinates its tags use. */
    private _inAxisSlot;
    /**
     * Paint the primitives placed directly above `record`. A backend that
     * batches series flushes first, so the batch so far lands under them and
     * the series after them on top, the way it keeps a 2D fallback type in order.
     */
    private _paintSlot;
    /**
     * Top (overlay) canvas: top-layer primitives + crosshair. Cheap repaint on
     * cursor moves. `cross.x` is the shared plot x (vertical line, drawn in every
     * pane for a global crosshair); `cross.yLocal` is the price-line y for the
     * hovered pane only (null elsewhere); `cross.showTimeTag` draws the date tag
     * on the bottom pane's axis strip.
     */
    paintTop(cross: {
        x: number;
        yLocal: number | null;
        showTimeTag: boolean;
    } | null, ctx: PaneRenderContext, target?: CanvasRenderingContext2D): void;
    /** What this pane's primitives put on the axes (`IPrimitive.axisMarks`). */
    axisMarks(ctx: PaneRenderContext): AxisMarks[];
    /** Axis marks under the crosshair's tags: this pane's prices, and every pane's times on the bottom one. */
    private _paintAxisMarks;
    /**
     * The scale this pane's price readout belongs to: the one the chart's price
     * source maps to while it shows here, else the one its first visible price
     * series maps to, falling back to the right scale. A pane whose series
     * sit on the left axis has nothing on the right one, and reading the
     * crosshair price off it would tag the cursor with the 0..1 placeholder.
     */
    private _readoutScale;
    /**
     * The scale a price quoted for this pane belongs to: the crosshair readout,
     * the price on a click or a drag, and the chart's coordinate API all mean
     * this one. It is the right scale in every layout that has not moved an axis.
     */
    readoutScale(): PriceScale;
    /** Media-px y of a price on this pane's readout scale. The inverse of `yToPrice`. */
    priceToY(price: number): number;
    /** Price at a media-px y on this pane (crosshair magnet, click/drag readout). */
    yToPrice(y: number): number;
}
