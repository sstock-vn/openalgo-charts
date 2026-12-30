import type { CrosshairMoveEvent, ChartNavigationOptions } from './chart-types.js';
import type { Chart } from './chart.js';
import type { PriceScale } from '../scale/price-scale.js';
import { type WheelKeyOptions } from '../input/wheel.js';
import { type PinchState } from '../input/touch.js';
import type { PrimitiveHit } from '../primitives/primitive.js';
import type { TimeNavigatorOptions } from '../primitives/time-navigator.js';
/**
 * One call to a `subscribeDrag` subscription: a move, or the release. One
 * entry per subscription, rather than one per callback, so unsubscribing is
 * one removal.
 */
interface SubscribedDrag {
    end: boolean;
    id: string;
    price: number;
    time: number;
}
/**
 * The slice of the chart the input routing reads and drives. The chart itself
 * is the host: each member carries the name and the type of the chart's own,
 * so the moved code reads as it did in chart.ts, and a member the chart
 * renames or retypes fails to compile here. The writable fields are the
 * chart's own, assigned here.
 */
export interface InputHost {
    readonly _destroyed: Chart['_destroyed'];
    readonly _panes: Chart['_panes'];
    readonly _primaryPane: Chart['_primaryPane'];
    readonly _container: Chart['_container'];
    readonly _doc: Chart['_doc'];
    readonly _width: Chart['_width'];
    readonly _height: Chart['_height'];
    readonly _leftAxisWidth: Chart['_leftAxisWidth'];
    readonly _rightAxisWidth: Chart['_rightAxisWidth'];
    readonly _timeAxisHeight: Chart['_timeAxisHeight'];
    readonly _timeScale: Chart['_timeScale'];
    readonly _dataLayer: Chart['_dataLayer'];
    readonly _navigation: Chart['_navigation'];
    readonly _timeNav: Chart['_timeNav'];
    readonly _motion: Chart['_motion'];
    readonly _branding: Chart['_branding'];
    readonly _indicators: Chart['_indicators'];
    readonly _seriesRecords: Chart['_seriesRecords'];
    readonly _bus: Chart['_bus'];
    readonly _shortcuts: Chart['_shortcuts'];
    readonly _firstDataId: Chart['_firstDataId'];
    readonly _timeNavPane: Chart['_timeNavPane'];
    readonly _theme: Chart['_theme'];
    readonly _gridVert: Chart['_gridVert'];
    readonly _gridHorz: Chart['_gridHorz'];
    readonly _zoomAnchor: Chart['_zoomAnchor'];
    readonly _animZoom: Chart['_animZoom'];
    readonly _doubleClick: Chart['_doubleClick'];
    _crosshairMode: Chart['_crosshairMode'];
    /** The fling velocity and its last sample: the chart's own fields, which a test sets there by name. */
    _dragVelocity: Chart['_dragVelocity'];
    _lastDragX: Chart['_lastDragX'];
    _lastDragT: Chart['_lastDragT'];
    /** The chart's own listener functions, added here and removed by the chart, by identity. */
    readonly _onPointerEnter: Chart['_onPointerEnter'];
    readonly _onContextMenu: Chart['_onContextMenu'];
    readonly _onPointerDown: Chart['_onPointerDown'];
    readonly _onPointerMove: Chart['_onPointerMove'];
    readonly _onPointerUp: Chart['_onPointerUp'];
    readonly _onPointerUpNative: Chart['_onPointerUpNative'];
    readonly _onPointerCancel: Chart['_onPointerCancel'];
    readonly _onLostPointerCapture: Chart['_onLostPointerCapture'];
    readonly _onPointerLeave: Chart['_onPointerLeave'];
    readonly _onWheel: Chart['_onWheel'];
    readonly _onDblClick: Chart['_onDblClick'];
    readonly _onKeyDown: Chart['_onKeyDown'];
    /** The chart's other collaborators, whose methods this code calls directly. */
    readonly _layout: Chart['_layout'];
    readonly _legendStack: Chart['_legendStack'];
    _now: Chart['_now'];
    _pixelRatio: Chart['_pixelRatio'];
    _renderContext: Chart['_renderContext'];
    _axesBlank: Chart['_axesBlank'];
    _paneLayout: Chart['_paneLayout'];
    _bottomPaneIndex: Chart['_bottomPaneIndex'];
    _ensureScaled: Chart['_ensureScaled'];
    _xToTime: Chart['_xToTime'];
    _mutateTimeScale: Chart['_mutateTimeScale'];
    _emitViewport: Chart['_emitViewport'];
    _emitViewportIfMoved: Chart['_emitViewportIfMoved'];
    _maybeLoadHistory: Chart['_maybeLoadHistory'];
    _startKinetic: Chart['_startKinetic'];
    _handleLegendAction: Chart['_handleLegendAction'];
    _feedTimeNav: Chart['_feedTimeNav'];
    _updateAccessibleSummary: Chart['_updateAccessibleSummary'];
    priceAxisLayout: Chart['priceAxisLayout'];
    resetScale: Chart['resetScale'];
    setPriceAxisAutoFit: Chart['setPriceAxisAutoFit'];
    _fitDefaultView: Chart['_fitDefaultView'];
    _hasFitContent: Chart['_hasFitContent'];
    fitContent: Chart['fitContent'];
    downloadScreenshot: Chart['downloadScreenshot'];
    setGridOptions: Chart['setGridOptions'];
    applyOptions: Chart['applyOptions'];
    maximizePane: Chart['maximizePane'];
    invalidate: Chart['invalidate'];
    _emit: Chart['_emit'];
}
export declare class ChartInput {
    private readonly _host;
    private _pointerInside;
    _keyTarget: HTMLElement | Document | null;
    _cursorPane: number | null;
    _cursor: {
        x: number;
        y: number;
    } | null;
    _dragging: boolean;
    /** A cancelled navigation sequence stays consumed until every held pointer ends. */
    _navigationCancelled: boolean;
    private _dragStartX;
    private _dragStartY;
    private _lastDragY;
    /** Pointers whose gesture the missed-release recovery already ended. */
    private readonly _endedPointers;
    readonly _pointers: Map<number, {
        x: number;
        y: number;
        pane: number;
    }>;
    _pinch: PinchState | null;
    private _pinchPane;
    private _dragStartOffset;
    private _indicatorTogglePress;
    /** Native double clicks can join a consumed count press to a newly empty plot row. */
    private _lastPressOnIndicatorToggle;
    private _previousPressOnIndicatorToggle;
    /** `subscribeClick` and `subscribeCrosshairMove` subscribers: the host's and the trade layer's alike. */
    readonly _clickCbs: Set<(externalId: string) => void>;
    readonly _crosshairCbs: Set<(e: CrosshairMoveEvent) => void>;
    _readoutTime: number | null;
    _pointerMoved: boolean;
    /** While true, pointer gestures place anchors instead of panning. */
    _placementMode: boolean;
    private _downPane;
    private _downX;
    private _downLocalY;
    /** Pressure at the press; a click reports this, since its release always reads 0. */
    private _downPressure;
    _dragId: string | null;
    private _dragPriceScale;
    private _dragCancelOnEscape;
    _hoverId: string | null;
    _hoverKey: string | null;
    /** Whether that primitive draws below the overlay, so leaving it must repaint the base. */
    private _hoverOnBase;
    _overlayFrozen: boolean;
    /** Takes down the timer and page listeners that end the snapshot (`_holdSnapshot`). */
    private _snapshotRelease;
    /** The navigator's buttons as configured, before the navigation policy withholds any. */
    _timeNavOwn: Pick<TimeNavigatorOptions, 'buttons' | 'latestButton'>;
    _wheelKeys: WheelKeyOptions;
    /** `subscribeDrag` subscribers. While there is one, an `ns-resize` price line drags. */
    readonly _dragCbs: Set<(drag: SubscribedDrag) => void>;
    _axisDrag: 'price' | 'time' | 'empty' | null;
    /** The scale a price-axis drag is rescaling: either side's, whichever strip was grabbed. */
    _axisDragScale: PriceScale | null;
    /** True once a primitive drag has actually moved (see the pointerup note). */
    private _dragMoved;
    /** Where the drag was grabbed, in data space, so deltas start at the press. */
    private _dragFrom;
    /** Active pane-divider drag: which boundary, and the weights/heights at grab time. */
    private _paneResize;
    private _axisStartCoord;
    private _axisStartMin;
    private _axisStartMax;
    private _axisStartSpacing;
    private _brandingPress;
    constructor(host: InputHost);
    _attachInput(): void;
    /** Take off what `_attachInput` put on, by the same function identities. */
    _detachInput(): void;
    _onPointerEnter(): void;
    /**
     * The chart renders as stacked canvases, so the browser's right-click
     * "Save image as…" would capture only the topmost (transparent overlay)
     * layer: a blank image. Just before the native menu opens, composite the
     * clicked pane's base layer *beneath* its overlay bitmap so the saved image
     * is the visible chart, and freeze overlay repaints (live ticks repaint every
     * few hundred ms and would wipe the snapshot while the menu is open). The
     * freeze lifts on the first input after the menu closes, on the chart or
     * anywhere on the page, when the page is hidden, or at `MENU_SNAPSHOT_MS`.
     * Apps that present their own menu (preventDefault on contextmenu) are
     * unaffected. Multi-pane note: the native save captures the clicked pane
     * only. Use `downloadScreenshot()` for the full multi-pane composite.
     *
     * A listener on the `contextmenu` **chart** event takes over entirely: it is
     * told what was hit, and the snapshot is skipped, since the app is raising a
     * menu of its own instead of the browser's.
     */
    _onContextMenu(e: MouseEvent): void;
    /**
     * Arm what ends the snapshot: the time bound, and the page-wide signs that
     * the menu has closed, since an open menu holds the pointer and a hidden page
     * has none. Not `pointerleave` or `blur`, which an engine may send as it opens.
     */
    private _holdSnapshot;
    /** Build the `contextmenu` payload: where the pointer is, and what it is over. */
    private _contextMenuEvent;
    /**
     * Classify what the pointer is over. A canvas hands an app a pixel, not an
     * object, so this is the part it cannot work out for itself, and the part
     * that decides which menu items make sense.
     */
    private _contextTarget;
    /** Vacant aligned cells have no scale target, even if a hidden scale exists. */
    private _axisAt;
    /**
     * Which series the pointer sits on, if any. A pane is one bitmap, so "on the
     * candle" has to be recomputed rather than looked up: take each series'
     * autoscale extents for the bar under the cursor and test the band they span,
     * with a few px of slack so a 1px line is still a target.
     */
    private _seriesAt;
    /**
     * The price under a pane-local y, for an event payload. Null on a strip or by
     * a blank axis: a drawing, alert or order placed there is one nobody can see.
     */
    private _priceAt;
    /** Resume overlay repaints after the native context menu closes. */
    private _unfreezeOverlay;
    private _localPoint;
    /** Container media px to the pane under it and that pane's local y. */
    private _project;
    /**
     * Every position a drag passed through since the previous move event, in
     * the same space as the payload's `point`. The rect and layout are read once
     * for the batch: a fast stroke coalesces several positions per frame, and
     * each one going back to the DOM is layout work on the pointer path.
     */
    private _dragSamples;
    /**
     * Pointer facts for a click. Modifiers and device come from the release,
     * pressure from the press: a release always reads 0, which would leave the
     * field carrying nothing on any device.
     */
    private _clickInfo;
    _onPointerDown(e: PointerEvent): void;
    _onPointerMove(e: PointerEvent): void;
    _onPointerUp(e: PointerEvent): void;
    /** Whether the pointer at (x, pane y) has left the press by more than the click slop. */
    private _movedFromPress;
    /** A press on a pane divider: start moving weight between the two panes. */
    private _beginDividerResize;
    /** A press on a price axis strip: arm a rescale of the scale drawn in it. */
    private _beginPriceAxisDrag;
    /** A press on a draggable primitive: arm its drag instead of a pan. */
    private _beginPrimitiveDrag;
    /** A move while a primitive is held (the caller checks `_dragId`): report the price and time under the pointer. */
    private _movePrimitiveDrag;
    /** A move while the plot is held: pan time, and price where the pointer and the scale allow. */
    private _movePan;
    /** The release of a primitive drag (the caller checks `_dragId`), a click on it when it never moved. */
    private _endPrimitiveDrag;
    /** A press-drag-release while placing: the two clicks it means. */
    private _endPlacement;
    /** A release that did not move: a click at the press point, on a hit or on the plot. */
    private _endClick;
    /**
     * DOM pointerup entry point. Mirrors the primary-button guard in
     * `_onPointerDown`: a right-click (or any non-primary mouse button) fires
     * pointerdown *and* pointerup, but `_onPointerDown` ignores it, so the
     * down state (`_downX`/`_downLocalY`/`_downPane`/`_pointerMoved`) is never
     * refreshed and still holds the *previous* left-click. Letting a non-primary
     * pointerup through would re-run the click branch against that stale position
     * and replay the last click (e.g. re-firing a Buy/Sell button, a phantom
     * order). Touch and pen tip contact use button 0. The internal
     * recovery call from `_onPointerMove` invokes `_onPointerUp` directly, so it
     * bypasses this filter and still ends a drag when a button release is missed.
     */
    _onPointerUpNative(e: PointerEvent): void;
    _onPointerCancel(e: PointerEvent): void;
    _onLostPointerCapture(e: PointerEvent): void;
    /** The corner mark's hit at a container x and pane y, whatever else is there. */
    private _brandingHit;
    /**
     * What the pointer is over on a pane, at a container x and pane y. The
     * corner mark comes last: a note pinned over it, or anything else there,
     * is what the user can see and means to grab, and the mark is only a link.
     */
    private _hitAt;
    _onPointerLeave(): void;
    /** The pointer left the plots, for the page or for a price axis, whose button under it is `hover`. */
    private _leavePlot;
    _onWheel(e: WheelEvent): void;
    _onDblClick(e: {
        clientX: number;
        clientY: number;
    }): void;
    private _beginPinch;
    private _updatePinch;
    private _cancelPrimitiveDrag;
    _onKeyDown(e: KeyboardEvent): void;
    /**
     * Whether the pointer is over the chart, as far as its keys are concerned.
     * A container taken out of the document under a still pointer, as a
     * framework does when it parks a view it keeps alive, is sent no
     * pointerleave, so the chart would go on answering hover-scoped keys
     * typed at whatever replaced it. Once seen out of the document the hover
     * is forgotten, and the chart back in place waits for the pointer to come
     * in again rather than trusting where it last was.
     */
    private _hovered;
    /** Scope gating: hover keeps keys chart-local; global always acts. */
    private _shortcutsActive;
    /** Execute a built-in command; returns false for unknown (custom) commands. */
    _runShortcut(command: string): boolean;
    /**
     * Track the primitive under the pointer: apply its cursor hint to the
     * container and repaint on hover enter/leave so lines/pills can render
     * hover states (they read `hoverId` off the render context).
     */
    _setHover(hit: PrimitiveHit | null): void;
    private _updateCursor;
    /**
     * Apply a navigation preference patch. Turning panning or zooming off also
     * stops the motion and ends the gesture it would have carried on, so a
     * setting a host applies mid-drag holds from that moment.
     */
    _patchNavigation(patch: Partial<ChartNavigationOptions>): void;
    /** Whether the navigation policy lets a shortcut or navigator command run. */
    _navigationAllowed(command: string): boolean;
    /** Show only the navigator buttons the policy allows, closing the gap a withheld group leaves. */
    _syncNavigatorPolicy(): void;
}
export {};
