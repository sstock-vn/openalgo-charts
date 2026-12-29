import type { Chart } from './chart.js';
import { Pane } from './pane.js';
import type { IndicatorEditOptions } from '../model/indicator-policy.js';
/**
 * Decimals a pane that does not quote the instrument prints at least.
 *
 * Two, the same floor the percent-rebase branch of `PriceScale.precision`
 * settles on, and for the same reason: a reading a trader compares against a
 * level has to survive the comparison. It applies to every study on a pane of
 * its own, a host's own registered descriptor included, because it is keyed on
 * the pane rather than on anything the descriptor declares.
 */
export declare const NON_INSTRUMENT_PRECISION = 2;
/**
 * The slice of the chart the pane stack reads, writes and drives. The chart
 * itself is the host: each member carries the name and the type of the chart's
 * own, so the moved code reads as it did in chart.ts, and a member the chart
 * renames or retypes fails to compile here. The writable fields are the
 * chart's own, assigned here.
 */
export interface PanesHost {
    readonly _panes: Chart['_panes'];
    readonly _firstPane: Chart['_firstPane'];
    readonly _pricePanes: Chart['_pricePanes'];
    readonly _collapsed: Chart['_collapsed'];
    readonly _container: Chart['_container'];
    readonly _doc: Chart['_doc'];
    readonly _theme: Chart['_theme'];
    readonly _timeScale: Chart['_timeScale'];
    readonly _dataLayer: Chart['_dataLayer'];
    readonly _pixels: Chart['_pixels'];
    readonly _indicators: Chart['_indicators'];
    readonly _seriesProvenance: Chart['_seriesProvenance'];
    readonly _firstDataId: Chart['_firstDataId'];
    readonly _priceFormatter: Chart['_priceFormatter'];
    readonly _priceScaleOptions: Chart['_priceScaleOptions'];
    readonly _priceAxisWidth: Chart['_priceAxisWidth'];
    readonly _timeAxisHeight: Chart['_timeAxisHeight'];
    readonly _width: Chart['_width'];
    readonly _height: Chart['_height'];
    readonly _legendIconSize: Chart['_legendIconSize'];
    readonly _movablePrimaryPane: Chart['_movablePrimaryPane'];
    readonly _eventMarkers: Chart['_eventMarkers'];
    readonly _destroyed: Chart['_destroyed'];
    readonly _timeNav: Chart['_timeNav'];
    readonly _anchored: Chart['_anchored'];
    _primaryPane: Chart['_primaryPane'];
    _eventPane: Chart['_eventPane'];
    _drawingState: Chart['_drawingState'];
    _layoutRatio: Chart['_layoutRatio'];
    _leftAxisWidth: Chart['_leftAxisWidth'];
    _rightAxisWidth: Chart['_rightAxisWidth'];
    _axisColumnWidth: Chart['_axisColumnWidth'];
    _emptyPriceAxis: Chart['_emptyPriceAxis'];
    /** The chart's other collaborators, whose methods this code calls directly. */
    readonly _scales: Chart['_scales'];
    readonly _legendStack: Chart['_legendStack'];
    readonly _primitives: Chart['_primitives'];
    _pixelRatio: Chart['_pixelRatio'];
    _newBackend: Chart['_newBackend'];
    _primaryIndex: Chart['_primaryIndex'];
    _ensureScaled: Chart['_ensureScaled'];
    _policyAllows: Chart['_policyAllows'];
    _syncTimeNavPane: Chart['_syncTimeNavPane'];
    removePrimitive: Chart['removePrimitive'];
    _paintNow: Chart['_paintNow'];
    applySize: Chart['applySize'];
    movePane: Chart['movePane'];
    invalidate: Chart['invalidate'];
    _emit: Chart['_emit'];
}
export declare class ChartPanes {
    private readonly _host;
    /** Pane currently maximized, and the weights to restore when it un-maximizes. */
    _maximizedPane: number | null;
    constructor(host: PanesHost);
    /**
     * A pane whose prices have a place on screen, scaled. A strip has none: the
     * pointer events report no price there, and a conversion that still did
     * would put an overlay or a nudged drawing inside a strip nobody can read.
     */
    _mappedPane(paneIndex: number): Pane | null;
    _ensurePane(index: number): void;
    _addPane(weight?: number): Pane;
    /**
     * Measure the container once more, a frame after construction.
     *
     * The size read in the constructor is only what the browser has resolved so
     * far. A chart created from a script that runs before the flex/grid layout
     * settles measures a pre-layout box, lays its panes into it, and then hears
     * the *same* stale contentRect from the ResizeObserver in that frame, so
     * nothing corrects it until an unrelated resize: the reported symptom is a
     * large empty band under the chart that a refresh makes go away.
     *
     * Only a real measurement is allowed to win. Zero or absent means a container
     * that is hidden or not in the document yet, and overwriting a size the host
     * applied by hand with that would be a worse bug than the one being fixed;
     * the ResizeObserver still picks such a container up when it appears.
     */
    _remeasure(): void;
    /**
     * Distribute height across panes by weight; sync the shared time-scale width.
     *
     * `geometryOnly` sizes the layout arithmetic (pane boxes, scale heights, the
     * time-scale width) and leaves the DOM and the canvases alone. The vector
     * export uses it to paint at a size that is not the screen's and then to put
     * the screen's back, without clearing a canvas or moving a flex box on the
     * way through.
     */
    _relayout(geometryOnly?: boolean): void;
    /**
     * A hairline between stacked panes: on every pane but the one against the
     * chart's top, whole device pixels tall, in the form `Pane.setSeparator`
     * picks for the ratio the panes were laid out at. It sits on the DOM box,
     * so it is exactly on the boundary the user drags.
     */
    _syncSeparators(): void;
    /**
     * The device pixel ratio pane boundaries are rounded at: the one the panes
     * were last laid out at, so hit testing, `priceToCoordinate` and the DOM
     * boxes agree even when the ratio has moved with no event to say so (a
     * scale-only emulation, a browser with neither signal) until the next
     * relayout. Before the first layout, the ratio now.
     */
    _ratioForLayout(): number;
    /**
     * Reserve the chart-wide axis columns: a left one as soon as any pane has a
     * left price scale in use, and the right one unless every scale in use has
     * moved off it. A chart with nothing on any scale keeps its right column,
     * which is where an empty chart's ladder belongs; the columns are chart-wide
     * rather than per pane because the panes share one time axis and their plots
     * have to start and end at the same x.
     */
    _recomputeAxisColumns(): void;
    private _measureAxisColumns;
    /**
     * The share of the chart a pane gets. While one pane is maximized it takes
     * everything and the rest take nothing, so they lay out at zero height and
     * are hidden outright rather than collapsed to a sliver. A sliver still
     * paints a strip of squeezed candles and a separator hairline above the very
     * pane the user asked to see on its own.
     *
     * Stored weights are never touched, so restoring is exact and `getState`
     * cannot persist a placeholder.
     */
    _layoutWeight(index: number): number;
    /** First pane with a share of the chart: the one that sits against the top edge. */
    _topPaneIndex(): number;
    /**
     * Last pane with a share of the chart: the one that owns the time axis, even
     * as a strip, so the axis stays at the foot of the chart. `open` asks for the
     * last one with a plot instead, which is where chart furniture belongs.
     */
    _bottomPaneIndex(open?: boolean): number;
    /** Drawn as a strip right now: a maximized pane shows whole whatever it is set to. */
    _collapsedShown(index: number): boolean;
    /** Grab tolerance around a pane boundary, in media px. */
    private static readonly DIVIDER_GRAB;
    /**
     * The two panes a press at `y` resizes, or null. Boundary `i` separates pane
     * `i` from pane `i + 1`; the last pane's bottom is the chart edge and is not
     * draggable. A strip keeps its height, so a boundary beside one moves height
     * between the nearest open panes either side of it. A pane hidden behind a
     * maximized one is never a side: dragging it would rewrite a weight nobody
     * can see.
     */
    _dividerAt(y: number): [number, number] | null;
    /** Whether a pane may go: never the price pane, nor one holding a study whose policy keeps it. */
    _canRemove(index: number, options?: IndicatorEditOptions): boolean;
    /** The work of `Chart.removePane`, which carries the documented contract. */
    removePane(index: number, options: IndicatorEditOptions): boolean;
    /**
     * Keep the saved drawings' slots in step with a pane that moved or went,
     * for the draw tier that has not loaded yet: it reads them from
     * `drawingState()` whenever it arrives, and a stale slot would put a drawing
     * on the wrong pane or recreate one that is gone. The slot is the draw
     * tier's document and opaque here, so only its pane field is touched, on a
     * copy, and a drawing on a removed pane goes with it, as the tier drops it.
     * A tier that is listening writes its own document right after the event.
     */
    private _remapSavedDrawings;
    /** Whether a pane may swap with its neighbour: there is one, and neither is a price pane that stays put. */
    _canMove(index: number, direction: -1 | 1): boolean;
    /** The work of `Chart.movePane`, which carries the documented contract. */
    movePane(index: number, direction: -1 | 1): boolean;
    /** The work of `Chart.setPrimaryPaneIndex`, which carries the documented contract. */
    setPrimaryPaneIndex(index: number): boolean;
    /** Slot of the pane holding the primary series, the price pane before there is one. */
    _firstPaneSlot(): number;
    /** The work of `Chart.maximizePane`, which carries the documented contract. */
    maximizePane(index: number): boolean;
    /**
     * Whether a pane other than the price pane is left with nothing a user put
     * there: no series, and no primitive but the chart's own furniture (the time
     * navigator, an anchored primitive, which moves to wherever it is anchored).
     * Moving a study away, a failed add and a restore prune such a pane. Removing
     * a study prunes its pane on the series alone, see `ChartStudies._forgetIndicator`.
     */
    _holdsOnlyFurniture(pane: Pane): boolean;
    /** The work of `Chart.setPaneCollapsed`, which carries the documented contract. */
    setPaneCollapsed(index: number, collapsed: boolean): boolean;
    /**
     * Cumulative top + height of each pane: the source of truth for the DOM
     * boxes, the canvases and hit-testing alike. A collapsed pane is a fixed
     * strip one legend row tall, with the time axis under it when it is the
     * bottom pane, and the open panes share what is left by weight, so folding
     * one never rewrites a stored weight.
     *
     * Every boundary between panes sits on a device pixel (`alignToDevicePixels`)
     * of the ratio the panes are laid out at (`_ratioForLayout`), so each canvas
     * covers a whole number of device pixels and the separator gets rows of its
     * own. It is done here rather than where the boxes are sized, so hit testing
     * reads the same boxes the DOM shows.
     */
    _paneLayout(): {
        top: number;
        height: number;
    }[];
    /** The layout by weight and strip height alone, before device-pixel rounding. */
    private _paneShares;
}
