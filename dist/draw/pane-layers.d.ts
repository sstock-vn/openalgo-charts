/**
 * The drawing controller's layers on each pane: under the series, over it,
 * and one in the series band per entry a drawing is placed above; listing
 * every drawing on the layer of the slot it paints in, and the placement
 * preview and the magnet's ring on the top layer.
 *
 * Its own module because the layers and the bookkeeping of what they last
 * listed belong to these methods alone. The controller reaches it through
 * `DrawingController._layerSet`, and it reaches the controller through
 * `LayerSetHost`. Members the controller calls are public on this internal
 * class; the tier entry does not export it.
 */
import type { Drawing } from './types.js';
import type { DrawingController } from './controller.js';
import { DrawingLayer } from './layer.js';
import { GestureLayer } from './gesture-layer.js';
/**
 * The layers of one pane: under the series, over it, and one inside the
 * series band for each entry a drawing is placed above.
 */
interface PaneLayers {
    bottom: DrawingLayer;
    top: GestureLayer;
    series: Map<string, DrawingLayer>;
}
/**
 * The slot a drawing paints in: `entry:<id>` while the entry it is placed
 * above is in its pane's series band, else its side of the series by `zIndex`.
 */
export declare function slotOf(d: Drawing, entries: readonly string[]): string;
/**
 * The slice of the controller the layers read, typed from the controller's
 * own members as `HistoryHost` is.
 */
export interface LayerSetHost {
    readonly _chart: DrawingController['_chart'];
    readonly _opts: DrawingController['_opts'];
    readonly _drawings: DrawingController['_drawings'];
    readonly _selection: DrawingController['_selection'];
    readonly _hovered: DrawingController['_hovered'];
    readonly _linkedPreviews: DrawingController['_linkedPreviews'];
    readonly _pointerKind: DrawingController['_pointerKind'];
    readonly _gestures: DrawingController['_gestures'];
    readonly _drag: DrawingController['_drag'];
    readonly _tool: DrawingController['_tool'];
    readonly _pending: DrawingController['_pending'];
    readonly _pendingPane: DrawingController['_pendingPane'];
    readonly _lastCursor: DrawingController['_lastCursor'];
    _entries: DrawingController['_entries'];
    _shownFilter: DrawingController['_shownFilter'];
    _aimPoint: DrawingController['_aimPoint'];
    _isFreehand: DrawingController['_isFreehand'];
    _lockedPoint: DrawingController['_lockedPoint'];
    _snapPoint: DrawingController['_snapPoint'];
    cancelDrag: DrawingController['cancelDrag'];
    select: DrawingController['select'];
}
export declare class PaneLayerSet {
    private readonly _host;
    readonly _layers: Map<number, PaneLayers>;
    /** Drawings an eraser drag has touched: still in the model, left unpainted until it lets go. */
    _hidden: ReadonlySet<string>;
    /** The slots the series-band drawings were last listed in; see `_slotSignature`. */
    _slotKey: string;
    /** The drawings the chart's interval hid when the layers were last listed; see `_followInterval`. */
    _offInterval: string;
    constructor(host: LayerSetHost);
    /** Every layer of every pane. */
    _allLayers(): DrawingLayer[];
    /**
     * The pair of layers for a pane, made on first use. The bottom one is added
     * first so a host that lists primitives sees them in paint order; the top one
     * adopts it so handles and hit-tests come from one place.
     */
    _layerFor(paneIndex: number): PaneLayers;
    /**
     * Whether a drawing paints on the top layer: over the series and outside
     * the series band, or lifted for a drag.
     */
    _onTop(d: Drawing, entries?: readonly string[]): boolean;
    /**
     * Each drawing placed in the series band, with the slot it resolves to now,
     * and each on a pane the chart does not have, which is listed once it does.
     */
    _slotSignature(): string;
    /** How many panes the chart has, or no limit for a host that does not say. */
    private _paneCount;
    /** List every drawing on the layer of the slot it paints in. */
    _syncLayers(): void;
    /**
     * One series-band layer per entry a drawing on this pane is placed above,
     * made on first use and dropped when its last drawing leaves, each painted
     * by the chart right after its entry. The top layer answers for them,
     * front to back, then for the layer under the series.
     */
    private _syncSeriesLayers;
    /**
     * Mirror the in-progress anchors (plus the cursor) into the preview slot.
     * The cursor point goes through the same aim as a click would, so the
     * preview shows the locked angle or the snapped anchor before it lands.
     */
    _syncPreview(): void;
    /** Every drawing off the chart (`hidden`) or held (`locked`), as `setOptions` last set them. */
    _hiddenAll: boolean;
    _lockedAll: boolean;
    /**
     * Take `setOptions`'s `hidden` and `locked` (undefined leaves one as it is).
     * Either one turning on drops a drag in progress and the selection, since
     * neither may stay in the user's hands; a change lists the layers again.
     */
    _syncOptions(hidden: boolean | undefined, locked: boolean | undefined): void;
    /**
     * Show where the magnet will land the next click, or nothing. A ring only
     * while a click would place an anchor: a tool armed, not a brush (which
     * inks where the pointer is), and the pull actually applying at the cursor.
     * Angle lock bypasses the magnet, so it hides the ring too.
     */
    _syncSnapRing(): void;
}
export {};
