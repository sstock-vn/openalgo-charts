/**
 * The drag of a drawing, a multi-selection or one handle: the gesture's
 * starting state, each frame applied from it, the magnet's pull on a grabbed
 * shape, a drag that moves copies, and the end or the cancel.
 *
 * Its own module for the reason chart.ts has collaborators: the gesture's
 * state belongs to these methods alone. The controller reaches it through
 * `DrawingController._drag`, and it reaches the controller through
 * `DragHost`; the public `cancelDrag` stays on the controller with its
 * documentation. Members the controller calls are public on this internal
 * class; the tier entry does not export it.
 */
import type { DrawingPoint, ScreenPoint, ViewportPoint } from './types.js';
import type { DrawingController, DragPayload } from './controller.js';
import type { DrawingHistoryEntry } from './drawing-history.js';
/**
 * The slice of the controller the drag reads and drives, typed from the
 * controller's own members as `HistoryHost` is.
 */
export interface DragHost {
    _drawings: DrawingController['_drawings'];
    readonly _chart: DrawingController['_chart'];
    readonly _opts: DrawingController['_opts'];
    readonly _screen: DrawingController['_screen'];
    readonly _history: DrawingController['_history'];
    readonly _layerSet: DrawingController['_layerSet'];
    readonly _selection: DrawingController['_selection'];
    readonly _shift: DrawingController['_shift'];
    get: DrawingController['get'];
    select: DrawingController['select'];
    toJSON: DrawingController['toJSON'];
    _selectable: DrawingController['_selectable'];
    _targets: DrawingController['_targets'];
    _insert: DrawingController['_insert'];
    _setSelection: DrawingController['_setSelection'];
    _sync: DrawingController['_sync'];
    _shownFilter: DrawingController['_shownFilter'];
    _noteKeys: DrawingController['_noteKeys'];
    _notePointer: DrawingController['_notePointer'];
    _snapPoint: DrawingController['_snapPoint'];
    _emitChange: DrawingController['_emitChange'];
}
export declare class DrawingDrag {
    private readonly _host;
    /**
     * Drawings that live under the series but are painted on the top layer for
     * the length of a drag. The top layer repaints on the cursor tier; the
     * bottom one costs the series every frame, which is the difference between
     * a drag that follows the hand and one that stutters through the candles.
     */
    readonly _lifted: Set<string>;
    /**
     * One gesture's starting state. `items` are ids rather than objects because
     * an undo mid-drag replaces every drawing object, and a stale reference
     * would move a shape that is no longer in the model.
     */
    _dragStart: {
        id: string;
        handle: number | null;
        from: DrawingPoint;
        /** The press on its pane's plot, in media px: what a viewport drawing moves by the pointer from. */
        origin: ScreenPoint | null;
        /** For a shape grabbed by its body, the anchor of it the magnet lands. */
        anchor: number | null;
        /** The drawing that anchor is on: the one grabbed, or its copy. */
        lead: string;
        /** On a drag that copies, the copies it moves and the selection they replaced. */
        copy?: {
            ids: string[];
            sources: string[];
        };
        items: {
            id: string;
            paneIndex: number;
            points: DrawingPoint[];
            viewportPoints?: ViewportPoint[];
        }[];
        undo: DrawingHistoryEntry[];
        redo: DrawingHistoryEntry[];
    } | null;
    constructor(host: DragHost);
    /**
     * The anchor of a grabbed shape the magnet lands: the one nearest the
     * press, since what the hand is closest to is what it means to put down.
     */
    private _grabbedAnchor;
    /**
     * A shape's move with the magnet's pull on its grabbed anchor applied, or
     * null when nothing pulls: the whole shape shifts by what lands that one
     * anchor on the value, so it keeps its form.
     */
    private _pullShape;
    _onDrag(p: DragPayload): void;
    /** Whether a drag has left its press by more than the chart's click slop, on screen. */
    private _travelled;
    /**
     * Copies of `sources` for a drag to move, in the model and selected. A
     * copy is the user's own drawing, as a duplicate is: no policy, a fresh
     * id, and `_insert` drops the link lineage.
     */
    private _copies;
    /** A cancelled copy leaves nothing: its copies go, and the selection is what they were copied from. */
    private _dropCopies;
    private _emitDragPreview;
    /**
     * Roll back an interrupted drag and put back the undo and redo branches it
     * found. `sync` false leaves the layers and the chart state as they are,
     * for a caller that is about to renumber the panes they are listed by.
     */
    cancelDrag(sync?: boolean): boolean;
    /** Apply one drag frame to the model, from the gesture's snapshot. */
    private _moveDrag;
    /** A dragged anchor on the nearest bar's time, when the placement asks for it. */
    private _onBar;
    /** Put a drawing's anchors back as a gesture found them. */
    private _restoreAnchors;
    _onDragEnd(): void;
    /**
     * The per-frame half of a drag: only the top layers of the panes the
     * gesture touches are re-listed, so the repaint stays on the cursor tier.
     * Everything moving is on a top layer by then (anything under the series
     * was lifted when the gesture began), and the bottom layers have not
     * changed since, so re-listing them would cost a series repaint for
     * nothing.
     */
    private _syncDrag;
}
