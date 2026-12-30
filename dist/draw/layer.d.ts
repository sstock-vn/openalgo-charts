/**
 * A `DrawingLayer` renders the drawings of one pane and answers the chart's
 * hit-test. Anchors live in `{ time, price }`, so the layer maps them through
 * the *fractional* index helpers: the gapless axis means an anchor can sit
 * between bars (inside a collapsed weekend) or past the last one (a forward
 * projection), and whole-index lookups have nothing to return there.
 *
 * Each pane carries a `bottom` layer for drawings with a negative `zIndex`
 * (under the series), a `top` one for the rest, and a `series` layer for each
 * series-band entry a drawing is placed above (`stackAbove`), which the chart
 * paints right after that entry's series. The top one takes over handles and
 * hit-testing for the others through `setBelow`, so a shape parked under the
 * candles still shows its grab handles above them and a click lands on
 * whatever the eye sees on top: the top layer's bodies first, then each layer
 * under it in the order they paint, front to back.
 *
 * Hit ids are `draw:<id>` for the body and `draw:<id>#<n>` for anchor `n`, so
 * the controller can tell "move the whole shape" from "move this handle".
 *
 * A viewport drawing (`space: 'viewport'`) skips the time and price mapping:
 * its anchors are fractions of this pane's plot and scale by the plot size in
 * the render context, which is all that pan and zoom never touch. The one step
 * added is keeping its box inside the plot. Everything after the projection
 * (paint, handles, hit-testing) is shared, so the two spaces cannot drift
 * apart in how they are grabbed.
 *
 * The hover ring, the magnet ring and the hover handles are all overlay
 * state: they change on every pointer move, so they must only ever cost the
 * top canvas. The layer that paints them is the one whose `requestUpdate`
 * the chart maps to the cursor tier, which is why the bottom layer of a pair
 * stores that state and asks for nothing.
 *
 * A hit test asks a tool for its distance only where the drawing can be: each
 * layer keeps a box per drawing (src/draw/hit-index.ts) and a pointer outside
 * it costs four comparisons. The answer is the one a test of every drawing
 * gives, because a box covers every point its tool would report as a hit.
 */
import type { AxisMarks, IPrimitive, PrimitiveHost, PrimitiveRenderContext, PrimitiveHit, ZOrder } from '../index.js';
import type { DrawContext, Drawing, DrawingCursors, DrawingPoint, DrawingSelectionStyle, ScreenPoint, ViewportPoint } from './types.js';
import type { DrawingPlacementStyle } from './controller-types.js';
import { type PlotBox } from './viewport.js';
/**
 * Where a layer paints: under the series, in the series band (placed above an
 * entry by the controller, and over the series while it is not), or on top.
 */
export type DrawingLayerOrder = 'bottom' | 'series' | 'top';
/** The pointer kinds the layer sizes its targets for. */
export type DrawingPointerKind = 'mouse' | 'touch' | 'pen';
/** Read-only to the user (`policy.editable` false): selectable, never grabbed. */
export declare const readOnly: (d: Drawing | undefined) => boolean;
/**
 * Where a viewport drawing with anchors `points` sits on a plot of `width` by
 * `height`, in plot-relative media px: at those fractions, moved as a whole as
 * far as it takes to keep the tool's box (`DrawingTool.bounds`) inside the
 * plot. The fractions scale with the plot and a note's type does not, so it
 * is the box, measured here in pixels, that decides what stays on screen at
 * any size. What the layer paints and hit-tests, and what the controller
 * moves from, so a drag starts where the eye sees the drawing.
 */
export declare function placeViewportAnchors(d: Drawing, points: readonly ViewportPoint[], width: number, height: number): ScreenPoint[];
/**
 * The box a drawing's tool declares at `pts` (`DrawingTool.bounds`), asked
 * only of a complete anchor set, as `draw` and `distance` are. A box with one
 * corner (a hand-edited save, a host's patch) has no box of its own: it is
 * kept and not painted, and its anchors' own bounds place it.
 */
export declare function toolBounds(d: Drawing, pts: readonly ScreenPoint[]): PlotBox | undefined;
/**
 * A drawing's anchors in plot-relative media px: time and price through the
 * pane's scales, or viewport fractions through the plot size.
 */
export declare function projectAnchors(rc: PrimitiveRenderContext, d: Drawing): ScreenPoint[];
/**
 * Paint order: by `zIndex`, ties by array position. `Array.prototype.sort` is
 * stable, which is what makes the tie rule hold without a second key.
 */
export declare function sortByZIndex(drawings: readonly Drawing[]): Drawing[];
export declare class DrawingLayer implements IPrimitive {
    private readonly _order;
    /** In paint order. */
    private _drawings;
    private _host;
    private _selected;
    /** The drawing under the pointer, whether or not it is selected. */
    private _hovered;
    /** Where the next click will land while the magnet is pulling it. */
    private _snap;
    /** Anchors of the in-progress drawing, plus the live cursor point. */
    private _preview;
    /** The layers under this one, front to back, whose handles and hits this layer answers for. */
    private _below;
    /** The layer that has taken over this one's handles and hit-testing. */
    private _above;
    /** Sizes grab targets for the device last seen. */
    private _touch;
    /** Hit boxes per drawing, kept while nothing that places them changes. */
    private readonly _index;
    /** Paint positions of the selected, unlocked, shown drawings, or null until asked again. */
    private _selectedAt;
    constructor(order?: DrawingLayerOrder);
    attached(host: PrimitiveHost): void;
    detached(): void;
    zOrder(): ZOrder;
    /** Drawings overlay the price range; they never drive it. */
    autoscaleInfo(): null;
    /**
     * The drawings this layer paints and answers for. The hit boxes kept for
     * the previous list all go, so a drawing edited in place must be handed
     * over again, as the controller does after every edit, for a hover to see
     * where it now is.
     */
    setDrawings(drawings: readonly Drawing[]): void;
    /** Every drawing held (`DrawingControllerOptions.locked`): none answers a hit or shows a handle. */
    setLockedAll(on: boolean): void;
    private _lockedAll;
    /** What a selected drawing with an empty label shows where the label goes. */
    setLabelPlaceholder(text: string | undefined): void;
    private _placeholder;
    /** The host's words for the texts tools print (`DrawingControllerOptions.text`). */
    setText(text: DrawContext['text'] | undefined): void;
    private _text;
    /** How a selection looks: its axis marks and its handles. */
    setSelectionStyle(look: DrawingSelectionStyle): void;
    private _look;
    /** How the shape being placed paints: its opacity and the ring on its first anchor. */
    setPlacementStyle(look: DrawingPlacementStyle): void;
    private _placing;
    /**
     * How the pointer finds drawings: whether a fill is a hit target
     * (`interiors`), the body grab radius in media px (`tolerance`, undefined
     * for the built-in 6), and whether a locked drawing still takes a click
     * that selects it. Nothing paints differently, so nothing repaints.
     */
    setHitOptions(interiors: boolean, tolerance: number | undefined, lockedSelectable: boolean): void;
    private _interiors;
    /** The pointer's look over a drawing's body, over a handle, and while one is dragged. */
    setCursors(cursors: DrawingCursors): void;
    private _cursors;
    private _tolerance;
    private _lockedSelectable;
    /** Whether a lock keeps the pointer off `d`: always, unless locked drawings stay selectable. */
    private _lockedOut;
    /** The marks this layer's drawings put on the axes (see axis-marks.ts); the shape being placed counts as selected. */
    axisMarks(rc: PrimitiveRenderContext): AxisMarks | null;
    setSelected(ids: readonly string[]): void;
    /**
     * The drawing under the pointer. Its handles paint at a lighter weight than
     * a selection's, as the hint that it can be grabbed. Repaints only from the
     * layer that paints handles: the adopted bottom layer keeps the id for its
     * own bookkeeping and asks for nothing, since its repaint costs the series.
     */
    setHovered(id: string | null): void;
    hovered(): string | null;
    /**
     * The point the magnet will snap the next click to, or null when it is not
     * pulling. Painted as a hollow ring so the user sees the anchor land before
     * committing to it.
     */
    setSnapPoint(point: DrawingPoint | null): void;
    snapPoint(): DrawingPoint | null;
    /**
     * Size the grab targets for the device in use. Touch doubles the radii; a
     * mouse or a pen keeps the desktop sizes. The render context may carry the
     * same fact (`pointerType`), and when it does that wins per call, so a
     * first touch on a fresh chart is already sized right.
     */
    setPointerType(kind: DrawingPointerKind | null | undefined): void;
    /**
     * Paint `drawing` as the shape in progress. `marks` says what it puts on
     * the axes: `'selected'` (default) as a selected drawing, `'own'` its own
     * tags and bands whatever the selection look (the ruler under
     * `measureBands`), `'none'` nothing.
     */
    setPreview(drawing: Drawing | null, marks?: 'selected' | 'own' | 'none'): void;
    private _previewMarks;
    /**
     * Adopt the layers under this one, front to back: the order they paint in,
     * reversed. From then on this layer paints the handles of all of them and
     * answers `hitTest` for all of them, and the adopted layers paint bodies
     * only. Handles have to live up here: a selected drawing under the series
     * would otherwise have its handles buried under the candles, and a handle
     * you cannot see is a handle you cannot grab. Pass null to release.
     */
    setBelow(layer: DrawingLayer | readonly DrawingLayer[] | null): void;
    /** Repaint for overlay-only state, from the layer that paints it. */
    private _requestOverlay;
    /** Whether targets are sized for a fingertip on this call. */
    private _isTouch;
    private _grabRadius;
    private _handleRadius;
    private _points;
    /** Selected, unlocked drawings of this layer, in paint order. */
    private _handled;
    /**
     * The hovered drawing of this layer, when it is one that could be grabbed
     * and is not already showing selection handles.
     */
    private _hoverHandled;
    draw(ctx: CanvasRenderingContext2D, rc: PrimitiveRenderContext): void;
    private _drawingContext;
    private _drawContent;
    private _drawPlacementGuide;
    /**
     * Anchor handles. A hover shows them light (thin, translucent) as a hint
     * that the shape can be grabbed; a selection shows them at full weight.
     */
    private _drawHandles;
    /** The magnet ring: hollow, in the axis text colour, at the snap point. */
    private _drawSnapRing;
    hitTest(x: number, y: number, rc: PrimitiveRenderContext): PrimitiveHit | null;
    /**
     * Paint positions of the drawings `_handled` lists, less the registry check,
     * which is read live: a tool registered after the list was made makes its
     * drawings handled from then on, with no new list to say so.
     */
    private _selectedPositions;
    /**
     * A drawing's body box: none for one that cannot be hit, everywhere for a
     * tool the box table does not know, else its tool's box at this radius.
     */
    private _measure;
    private _hitHandle;
    private _hitBody;
}
