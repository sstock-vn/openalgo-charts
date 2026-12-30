/**
 * Drawing controller: the interaction and persistence layer over
 * `DrawingLayer`. It is **headless**: no DOM, no toolbar. A host sets the
 * active tool (from its own button, a shortcut, a command palette) and the
 * controller runs placement, selection, dragging, undo, and serialisation.
 *
 * It listens on the chart's event bus (`click`, `crosshair:move`, `drag`,
 * `drag:end`) rather than `subscribeClick`/`subscribeDrag`, which stay the
 * host's for its own order lines.
 *
 * Selection is a list. Every method that edits takes the whole list into one
 * undo entry, so a multi-drag, a batch delete or a paste of ten shapes is one
 * Ctrl+Z, which is what the hand that did it expects.
 */
import type { AlertDrawingValue, AlertDrawingInfo } from '../index.js';
import type { Drawing, DrawingInput, DrawingPatch, DrawingsDocument, MagnetMode, ScreenPoint, DrawingGroup, DrawingSpace, DrawingStackTarget } from './types.js';
import type { DrawingChartHost, DrawingControllerOptions, DrawingPlacementOptions, DrawingEditOptions } from './controller-types.js';
import { DrawingClipboard } from './clipboard.js';
import { type InputAnchorStep } from './input-anchors.js';
export type { DrawingChartHost, DrawingControllerOptions, DrawingGestureOptions, DrawingPlacementOptions, DrawingPlacementStyle, DrawingChangeKind, DrawingChangeEvent, DrawingEditOptions, } from './controller-types.js';
/**
 * The pointer facts the chart attaches to every gesture payload. Read
 * defensively throughout: a host built against an older engine, or a
 * synthetic event in a test, carries none of them, and the fallbacks are a
 * plain mouse click with nothing held.
 */
interface PointerFacts {
    modifiers?: {
        shift?: boolean;
        alt?: boolean;
        ctrl?: boolean;
        meta?: boolean;
    };
    pointerType?: string;
    pressure?: number;
}
export interface DragPayload extends PointerFacts {
    id: string;
    price: number;
    time: number;
    paneIndex: number;
    /** Container x, pane-local y. What a viewport drag measures, where the bars cannot. */
    point?: {
        x: number;
        y: number;
    };
    /** Where the gesture was grabbed; deltas measure from here, not frame one. */
    fromPrice?: number;
    fromTime?: number;
}
export declare class DrawingController {
    private readonly _chart;
    private _opts;
    private readonly _clipboard;
    /** Every conversion between data space and the screen. */
    private readonly _screen;
    /** The gestures that make no drawing: the temporary measure, box select and the eraser. */
    private readonly _gestures;
    /** Every pane's drawing layers; see pane-layers.ts. */
    private readonly _layerSet;
    private _drawings;
    private _groups;
    private _nextGroup;
    private readonly _linkedPreviews;
    private _destroyed;
    private _tool;
    /** The space the armed tool places in; data whenever no tool is armed. */
    private _toolSpace;
    private _pending;
    private _pendingPane;
    /** The first anchor a press put down before its click arrived (see `_pressPlace`), and whether the pointer was down at the last move. */
    private _pressAnchor;
    private _held;
    /** Selected ids, in the order they were picked. The first is the primary. */
    private _selection;
    /** The drawing under the pointer, from the chart's own hit-test. */
    private _hovered;
    /** Shift as of the last pointer report: what angle lock reads mid-preview. */
    private _shift;
    /** Ctrl or Cmd as of the last pointer report: the strong magnet while held. */
    private _strong;
    /** Placement mode as this controller last set it. */
    private _placing;
    /** The chart interval drawings are shown for; see `interval()`. */
    private _interval;
    /** The device behind the last pointer report, for target sizing. */
    private _pointerKind;
    /** Undo, redo and the host's own edits; see drawing-history.ts. */
    private readonly _history;
    /** The drag of a drawing or its handle; see drawing-drag.ts. */
    private readonly _drag;
    private readonly _off;
    private _anchors;
    /** The host's timeline an anchor step goes to instead of this history; see `delegateInputAnchorSteps`. */
    private _anchorSteps;
    private _lastCursor;
    /**
     * Bar under the cursor, carried by the crosshair event, with the time the
     * crosshair reported for it: the magnet lands anchors on that bar's values
     * at that bar's time.
     */
    private _lastBar;
    constructor(chart: DrawingChartHost, options?: DrawingControllerOptions);
    /**
     * Arm a tool for placement, or pass null to return to the cursor. With
     * `options.space` set to `'viewport'` the drawing it places is pinned to the
     * screen; a tool that cannot be (see `DrawingTool.viewport`) throws.
     */
    setTool(toolId: string | null, options?: DrawingPlacementOptions): void;
    /** The space the armed tool places in: `'data'` unless it was armed for the viewport. */
    activeToolSpace(): DrawingSpace;
    /** `draw:tool`, carrying the space only when it is not the default, as the payload always has. */
    private _emitTool;
    /**
     * Ask the chart to stop panning and report gestures as anchor placement.
     * Guarded so a base bundle predating `setPlacementMode` still loads the tier.
     */
    private _setPlacementMode;
    /**
     * The armed tool's placement mode, or a gesture's. The gestures are asked even with a tool
     * armed: their answer is also how they read the next press, and a stale one would take it.
     */
    private _placementWanted;
    activeTool(): string | null;
    setOptions(patch: DrawingControllerOptions): void;
    /** The snap mode in force, after the boolean form has been folded. */
    magnetMode(): MagnetMode;
    /** Whether the magnet also snaps to the overlay studies (`magnetIndicators`). Since 2.7.5. */
    magnetIndicators(): boolean;
    /**
     * Whether a temporary measure (Shift+click on empty space) is on the chart.
     * `draw:measure` (`{ active }`) fires when one starts and when it goes. A
     * host routing Escape to `cancel()` only while placing passes this too.
     */
    measuring(): boolean;
    /**
     * Eraser mode: a click on a drawing deletes it, and a drag deletes every
     * drawing it crosses, as one undo step on release. What the user could not
     * delete by selecting it (read-only, locked, unselectable or hidden) stays.
     * While it is on the chart is in placement mode, so a drag erases rather
     * than pans. Turning it on disarms any tool; arming a tool, `cancel()` and
     * `setEraser(false)` turn it off. `draw:eraser` (`{ active }`) fires on
     * each change.
     */
    setEraser(active: boolean): void;
    /**
     * Ruler mode, a measure that is not a drawing: the next click, or a
     * press-drag, puts down a temporary ruler that reads as a Shift+click one
     * does; a second click, or the drag's release, holds it still, and the
     * click after takes it away and ends the mode. Nothing enters the model,
     * the undo history or a save. Turning it on disarms any tool and the
     * eraser; arming a tool, `cancel()` and `setRuler(false)` end it.
     * `draw:ruler` (`{ active }`) fires on each change. Since 2.7.5.
     */
    setRuler(active: boolean): void;
    /** Whether ruler mode is on. Since 2.7.5. */
    ruling(): boolean;
    /** Drop what is in hand and disarm any tool, for a mode that takes the pointer (eraser, ruler). */
    private _disarm;
    /** Whether eraser mode is on. */
    erasing(): boolean;
    /**
     * The drawing under the pointer, selected or not, as the chart's hit-test
     * last reported it. What a host passes as `hasTarget` to the key mapping,
     * and what a context menu opens on.
     */
    hovered(): string | null;
    /** The clipboard behind copy / cut / paste, for a host reporting failures. */
    clipboard(): DrawingClipboard;
    /** Named drawing sets, returned as detached records. */
    groups(): readonly DrawingGroup[];
    /**
     * Group live drawings, replacing any previous membership for those ids. A
     * read-only drawing's group is the host's, so it is left where it is
     * unless `options.force` is set.
     */
    createGroup(name: string, ids: readonly string[], options?: DrawingEditOptions): DrawingGroup | null;
    /** Rename a group. One that holds a read-only drawing is the host's, and needs `options.force`. */
    renameGroup(id: string, name: string, options?: DrawingEditOptions): boolean;
    /**
     * Remove a group, optionally deleting all its drawings as one edit. One
     * that holds a read-only drawing is the host's, and needs `options.force`.
     */
    removeGroup(id: string, removeDrawings?: boolean, options?: DrawingEditOptions): boolean;
    /**
     * Make a grouping edit. The host's forced one is its own act, so every
     * recorded step takes it as well, and no undo or redo reverses it.
     */
    private _regroup;
    /** The live group `id`, unless it holds a read-only drawing and the call is not forced. */
    private _group;
    /**
     * Move one step through the rendered stack, within the slot it paints in:
     * its side of the series, or the entry it is placed above. `placeInStack`
     * moves it between slots.
     */
    reorder(id: string, direction: -1 | 1): boolean;
    /**
     * Move a drawing directly above or below `target` in its pane's paint
     * order, as one undo step. Next to another drawing it joins the slot that
     * drawing paints in; above a series-band entry (`chart.seriesStack`) it is
     * placed on that entry, under the drawings already there; below one it goes
     * on top of the slot under that entry, the drawings behind the series when
     * the entry is the first. A slot's drawings are renumbered, below the series
     * up to -1 and elsewhere from 0. False, with nothing recorded, for a target
     * on another pane, one the host cannot report, or a move that changes nothing.
     * Like `reorder`, it is outside a drawing's policy.
     */
    placeInStack(id: string, target: DrawingStackTarget, where: 'above' | 'below'): boolean;
    /** A pane's series band as the chart reports it, or none on a host that cannot. */
    private _entries;
    /** The drawings of one slot of a pane, in paint order. */
    private _slotMembers;
    private _remapPanes;
    /**
     * Every drawing, in list order, those the interval hides included. That is
     * creation order until a z-order call moves one; the list is the tie-break
     * for equal `zIndex`, so it is also the paint order within a band.
     */
    drawings(): readonly Drawing[];
    get(id: string): Drawing | undefined;
    /**
     * The chart interval drawings are shown for: the data context's `interval`
     * when the controller was built, then as each `data:context` announces it,
     * or null when the host names none (or a blank one), and then every drawing
     * shows. Each drawing's `intervals` range is read against it.
     */
    interval(): string | null;
    /**
     * Whether a drawing is on the chart at the chart's interval: false for an
     * unknown id and for one whose `intervals` range leaves that interval out.
     * `visible` is not read; it is the user's own switch.
     */
    shownOnInterval(id: string): boolean;
    /**
     * The ids of the drawings the chart's interval leaves off the chart, in
     * model order. One pass for a caller asking about every drawing, as the
     * object inventory does on each refresh: `shownOnInterval` per id would
     * look each one up.
     */
    hiddenOnInterval(): string[];
    /** The test of whether a drawing is shown at the chart's interval, resolved once for a pass over many. */
    private _shownFilter;
    /**
     * Follow a change of the chart's interval: what it hides leaves the layers
     * and the selection, what it shows comes back. The layers are listed again
     * only when that set changed, since a list under the series costs the
     * series a repaint and a new symbol on the same interval changes nothing.
     */
    private _followInterval;
    get isDestroyed(): boolean;
    /** Apply a linked commit without adding to this chart's local undo history. */
    applyLinkedDrawing(id: string, drawing: Drawing | null): void;
    /** A linked drag paints over its committed drawing without changing saved state. */
    setLinkedPreview(id: string, drawing: Drawing | null): void;
    /** Reorder related drawings inside their existing slots, preserving unrelated local order. */
    reorderLinkedDrawings(ids: readonly string[]): void;
    /** Supported numeric levels, independent of whether the queried time lies on the shape. */
    alertInfo(id: string): AlertDrawingInfo;
    /** Numeric drawing value using the actual pane projection and collapsed time axis. */
    valueAt(id: string, time: number, level?: string): AlertDrawingValue | undefined;
    /**
     * Add a fully-specified drawing (import, or a host-authored one). One that
     * carries a restriction is the host's, and placing it is not a step the
     * user can take back, so it is not recorded.
     */
    add(drawing: DrawingInput): Drawing;
    /** `add`, with `placed` saying in `draw:add` that it completes a placement. */
    private _add;
    /**
     * Append one drawing without touching history or the layers. Split out so a
     * paste of several drawings is a single undo step rather than one per shape.
     */
    private _insert;
    private _mintId;
    /**
     * Patch one drawing. False when there is no such drawing, or when it is
     * read-only to the user and `options.force` is not set. A patch that
     * carries `policy` is the host's, and like a forced one records no step.
     *
     * Also false when the patch asks for a `space` the drawing could not be
     * moved to (a tool without viewport support, or a pane with no place on
     * screen, folded or hidden behind a maximized pane): the rest of the patch
     * still applies, and the false tells a host that the drawing is not in the
     * space it asked for, which a control showing that space has to say.
     */
    update(id: string, patch: DrawingPatch, options?: DrawingEditOptions): boolean;
    /**
     * Patch several drawings as one undo entry: a colour change across a
     * multi-selection is one edit to the user, so it is one Ctrl+Z too. Ids that
     * no longer exist are skipped, and so are read-only drawings unless
     * `options.force` is set; nothing is recorded when nothing is left, or
     * when every patch is the host's (forced, or carrying `policy`).
     */
    updateMany(patches: ReadonlyArray<{
        id: string;
        patch: DrawingPatch;
    }>, options?: DrawingEditOptions): void;
    private _applyPatch;
    /** Delete one drawing. A read-only one goes only with `options.force`. */
    remove(id: string, options?: DrawingEditOptions): boolean;
    /**
     * Delete several drawings as one undo entry. Unknown ids are ignored, and
     * read-only drawings stay unless `options.force` is set.
     */
    removeMany(ids: readonly string[], options?: DrawingEditOptions): void;
    /**
     * The delete shared by `remove`, `removeMany`, `cut` and `clear`. Returns
     * what went, and records nothing when nothing did.
     */
    private _removeIds;
    /** Delete every drawing the user may, as one undo entry; `options.force` takes the read-only ones too. */
    clear(options?: DrawingEditOptions): void;
    /**
     * Replace the selection, or with `additive` toggle each id into it (the
     * shift-click gesture). Ids that name nothing, or a drawing whose policy
     * says it cannot be selected, are ignored, so the selection only ever holds
     * drawings that are there to act on. Pass null to clear.
     */
    select(id: string | readonly string[] | null, additive?: boolean): void;
    private _selectable;
    /** The primary selection: the first id picked, or null. */
    selected(): string | null;
    /** Every selected id, in the order they were picked. */
    selection(): readonly string[];
    private _setSelection;
    private _emitChange;
    setZIndex(id: string, z: number): void;
    /** In front of every other drawing in its slot: its side of the series, or the entry it is placed above. */
    bringToFront(id: string): void;
    /** Behind every other drawing in its slot: its side of the series, or the entry it is placed above. */
    sendToBack(id: string): void;
    /**
     * Under the series (`zIndex` -1), out of the series band when it was placed
     * in it. A no-op for a drawing already there.
     */
    sendBehindSeries(id: string): void;
    /**
     * Over the series (`zIndex` 0), out of the series band when it was placed
     * in it. A no-op for a drawing already there.
     */
    bringAboveSeries(id: string): void;
    private _crossSeries;
    /** The other drawings sharing `d`'s pane and slot. */
    private _band;
    private _reorder;
    /**
     * Move drawings by a screen distance, `dx` right and `dy` down in media px,
     * as one undo entry. Pixels rather than data units so an arrow key moves a
     * shape the same visible amount on every pane and scale; with `nudge:
     * 'tick'` only the direction counts (a bar, a price step). Locked and
     * read-only drawings stay put.
     */
    nudge(ids: readonly string[], dxPx: number, dyPx: number): void;
    /**
     * Clone drawings, offset like a paste so the copies are visibly new, and
     * select the clones. One undo entry. Ids that name nothing are ignored. A
     * clone is the user's own drawing, so it carries no policy.
     */
    duplicate(ids: readonly string[]): Drawing[];
    /**
     * Put drawings on the clipboard. Defaults to the selection; pass an id or a
     * list of ids to copy something else. Resolves false when there was nothing
     * to copy, or when the payload could not be stored anywhere.
     */
    copy(target?: string | readonly string[] | null): Promise<boolean>;
    /**
     * Copy, then delete. The delete happens **only** after the clipboard write
     * resolves successfully, so a refused write leaves the model exactly as it
     * was rather than destroying a drawing that went nowhere. A read-only
     * drawing cannot be deleted, so it is not cut either: it stays, uncopied.
     */
    cut(target?: string | readonly string[] | null): Promise<boolean>;
    /**
     * Paste whatever is on the clipboard into this chart, offset from the
     * original so the copy is visibly a second object, and select the result.
     * Each pasted drawing is a fresh object with a fresh id, never a second
     * reference to the one copied, so editing the paste cannot alter its source
     * (or the clipboard).
     *
     * Anything that is not our payload (foreign text, a truncated or hand-edited
     * copy, a newer format) pastes nothing and resolves to an empty array: a
     * paste shortcut must not throw at the host because the user last copied a
     * spreadsheet cell.
     */
    paste(): Promise<Drawing[]>;
    /** Resolve an id list to live drawings; defaults to the selection. */
    private _targets;
    /** The slot this chart keeps its price pane in, read at each use because a host can move it. */
    private _pricePane;
    /**
     * A copy's anchors, offset from the original's in its own space. A viewport
     * copy moves the paste offset in pixels on both axes, as a fraction of the
     * pane it lands on, so it reads the same on a chart of any size, and stays
     * on that pane's plot when the original sits at its edge.
     */
    private _offsetAnchors;
    /** Nudge every anchor so a pasted copy is not hidden under its original. */
    private _offsetPoints;
    /**
     * Move a study's input anchor (a price input declared with `timeKey` and
     * `anchor: true`) to `point` as the user, the way dragging its handle does:
     * the time snaps to the bar under it, both halves stay inside the bounds the
     * inputs declare, a study the user may not configure refuses it, and the move
     * is one undo step in this history. For a host control that sets the point
     * another way, such as a point pick on the chart, so Undo takes it back like
     * a drag. A point written through the study's settings instead (a settings
     * dialog's Pick point) is one step of this history as well, unless it is
     * written inside `untracked` or forced on a study the user may not
     * configure, which are the host's own. False when the study has no anchor for `key` (or the controller was
     * built without input anchors), the study refuses, or it already holds the point.
     */
    moveInputAnchor(studyId: string, key: string, point: {
        time: number;
        price: number;
    }): boolean;
    /**
     * Hand the step each study input anchor move makes (a handle dragged, a
     * `moveInputAnchor`) to a timeline of the host's instead of this history,
     * until the returned function gives them back. For a host keeping one undo
     * history for the whole chart that already records the settings patch the
     * move writes, as the widget's `ChartHistory` does: held here as well, one
     * move would be taken back twice, and a press here would reach a step the
     * other timeline had already taken back. `record` is called once the patch
     * is written, in the same turn, with the step's own `undo` and `redo`
     * (each false once the settings have moved on from it); this history
     * records nothing for it and emits no `drawing:change`. A move made inside
     * `untracked` is the host's own and reaches neither. A later call takes
     * the steps from an earlier one. A point written to the settings some other
     * way, which this history otherwise holds as a step of its own, is not
     * handed over: the host's timeline sees that write itself.
     */
    delegateInputAnchorSteps(record: (step: InputAnchorStep) => void): () => void;
    undo(): boolean;
    redo(): boolean;
    /** Drop selected ids the model no longer holds, or that can no longer be selected. */
    private _pruneSelection;
    canUndo(): boolean;
    canRedo(): boolean;
    /**
     * The steps each branch holds, oldest first, by the number `drawing:change`
     * reported them under. For a host that keeps one timeline across drawings
     * and its own edits: a step missing from both branches has been taken away
     * (a reset, a trim, a host edit that left it nothing to do), and pressing
     * undo for it would reach an older step instead. A step still being
     * recorded, a drag in progress, is not listed until its change closes it.
     */
    historySteps(): {
        undo: number[];
        redo: number[];
    };
    /**
     * Run `fn` as the host's own act. An edit it makes records no undo step and
     * leaves both branches as they are, and every step already recorded takes
     * it in, the way a forced call does, so no later undo or redo reverses it.
     * Unlike `force` it reaches no read-only drawing, and `undo` or `redo`
     * inside it still moves along the branches. For a host keeping one timeline
     * across drawings and its own changes, whose own changes are never steps.
     */
    untracked<T>(fn: () => T): T;
    /**
     * Serialisable document, the same shape `ChartState.drawings` carries.
     * Transient drawings (`policy.persistent` false) are left out, and so is
     * their group membership.
     */
    toJSON(): DrawingsDocument;
    /** `drawings` as a document, with the groups narrowed to them. */
    private _document;
    /** Every drawing, transient ones too: an undo in the session reaches them. */
    private _historyText;
    /**
     * Replace every drawing. Accepts a {@link DrawingsDocument} or a 1.9.x bare
     * `Drawing[]`; both go through the migration, so an old save upgrades on
     * load. Clears the selection and history.
     */
    fromJSON(data: unknown): void;
    destroy(): void;
    private _onCrosshair;
    /** The chart's hit-test answer for the pointer position, whenever it changes. */
    private _onHover;
    private _setHovered;
    /** Remember the device behind a report and size the layers' targets for it. */
    private _notePointer;
    private _isFreehand;
    /**
     * Append one sample to the stroke in progress. Points arriving closer than a
     * bar-eighth apart in time carry no shape and would bloat the saved drawing,
     * so they collapse into the last one: a pointer can fire far faster than the
     * stroke actually changes direction.
     */
    private _inkPoint;
    /** Commit `pts` as a drawing of the armed tool and leave placement. */
    private _commit;
    /**
     * Commit the stroke a freehand gesture built, if it has any extent. The
     * samples are thinned first: a pointer reports every few px, and a stroke
     * kept whole costs a time and price conversion per sample on every frame
     * and a row per sample in every save, for a curve the eye cannot tell from
     * the thinned one. Thinning happens in screen space, since the tolerance is
     * a pixel one; a host that cannot map to pixels keeps every sample.
     */
    private _finishFreehand;
    /**
     * End a variable-anchor shape (polyline, path) at the anchors placed so far.
     * Those tools declare `points: 0`, so nothing else can ever complete them;
     * without this they collected vertices forever. Bound to double-click, and
     * public so a host can offer Esc / Enter too. No-op when there is nothing
     * placeable, so a stray double-click costs nothing.
     */
    finish(): boolean;
    /**
     * Abandon whatever is being placed: the anchors so far are dropped and,
     * unless the controller stays in drawing mode, the tool is disarmed too, so
     * one Escape returns the chart to the cursor the way a finished shape
     * would. With nothing pending, an armed tool is simply disarmed. Returns
     * whether anything changed, so a host can let the key fall through when it
     * did nothing.
     */
    cancel(): boolean;
    /**
     * Remove the last anchor placed on a variable-anchor tool (polyline, path)
     * still being drawn: the Backspace of placement. A fixed-anchor tool has
     * nothing to pop, since its anchors commit the moment the last one lands,
     * and a freehand stroke is one gesture rather than a list. Returns whether
     * an anchor went.
     */
    popAnchor(): boolean;
    private _onClick;
    /**
     * A press puts a shape's first anchor down where the pointer went down (its last hover), so a press-drag
     * previews while held: the chart replays the clicks only on release. Not one-anchor, freehand or `dragCommits: false`.
     */
    private _pressPlace;
    private _placePoint;
    /**
     * Where a click at `point` actually lands for the armed tool: on the 45
     * degree lock while Shift holds the free end of a line, else on the magnet
     * when it pulls, else where it was. The lock wins over the magnet because a
     * snapped price would bend the exact angle the lock exists to give.
     */
    private _aimPoint;
    /**
     * The free end of a two-anchor line under angle lock, or null when the lock
     * does not apply: no Shift, a tool without the flag, no anchor yet to
     * measure from, or a host that cannot map pixels (the lock is a screen
     * angle, so there is nothing to lock to in data space).
     */
    private _lockedPoint;
    /**
     * Where the magnet lands `point`, or null when it does not pull: the
     * nearest O/H/L/C of `bar` on the price pane, the nearest plotted value on
     * a study pane (`snap.ts`). Ctrl held pulls as the strong magnet whatever
     * the mode. A placement reads the bar the chart reported under the
     * pointer; a drag, which reports none, passes the bar under its time.
     */
    private _snapPoint;
    /** Shift and Ctrl (Cmd) as the last pointer report carried them: the angle lock and the strong magnet. */
    private _noteKeys;
    /** Roll back an interrupted drag and leave the pre-gesture undo/redo stacks intact. */
    cancelDrag(): boolean;
    /**
     * The drawing's anchors in container media px, the space `timeToCoordinate`
     * and `priceToCoordinate` answer in, whichever space it is anchored in. What
     * a host places an overlay by (an inline editor, a popover). Null for an
     * unknown id, or when the drawing's pane has no place on screen (folded to
     * a strip, or hidden behind a maximized pane).
     */
    screenPoints(id: string): ScreenPoint[] | null;
    /** Push the current list into each pane's layers and into the chart state. */
    private _sync;
}
