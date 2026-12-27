/**
 * The drawing controller's undo history: the two branches of snapshots, the
 * step being recorded, and the host's own edits, which every recorded step
 * takes in so that no undo reverses them.
 *
 * Its own module because the history is the part of the controller most
 * sensitive to policy and linking, and it was interleaved with pointer
 * handling. The controller reaches it through `DrawingController._history`,
 * and it reaches the controller through `HistoryHost`; the public undo, redo
 * and history methods stay on the controller with their documentation.
 * Members the controller calls are public on this internal class; the tier
 * entry does not export it, so none of it reaches the published declarations.
 */
import type { DrawingPatch, DrawingsDocument } from './types.js';
import type { DrawingController } from './controller.js';
import type { InputAnchorStep } from './input-anchors.js';
export interface DrawingHistoryEntry {
    before: string;
    after: string;
    step: number;
    external?: InputAnchorStep;
}
/**
 * The slice of the controller the history reads and drives. The controller
 * itself is the host: each member carries the name and the type of the
 * controller's own, so the moved code reads as it did in controller.ts, and a
 * member the controller renames or retypes fails to compile here.
 */
export interface HistoryHost {
    _drawings: DrawingController['_drawings'];
    _groups: DrawingController['_groups'];
    readonly _chart: DrawingController['_chart'];
    readonly _opts: DrawingController['_opts'];
    readonly _drag: DrawingController['_drag'];
    readonly _anchorSteps: DrawingController['_anchorSteps'];
    get: DrawingController['get'];
    _pruneSelection: DrawingController['_pruneSelection'];
    _sync: DrawingController['_sync'];
    _emitChange: DrawingController['_emitChange'];
    _applyPatch: DrawingController['_applyPatch'];
    _document: DrawingController['_document'];
    _historyText: DrawingController['_historyText'];
}
export declare class DrawingHistory {
    private readonly _host;
    /** Snapshots for undo/redo; each is a full drawing list (they are small). */
    _undo: DrawingHistoryEntry[];
    _redo: DrawingHistoryEntry[];
    _pendingHistory: DrawingHistoryEntry | null;
    /** Depth of `untracked` runs, and the drawings as they were before the host's edit in progress. */
    private _untracked;
    private _hostEdit;
    /** The host's patches the recorded steps have yet to take, merged per drawing. */
    readonly _hostPatches: Map<string, DrawingPatch>;
    constructor(host: HistoryHost);
    undo(): boolean;
    redo(): boolean;
    /**
     * What moving the model from one snapshot to the other changes, the policy
     * allowing: the drawings whose content or place differs (`ids`), the
     * groups, and whether the order moved. `idle` when nothing is left to
     * move, and `held` when the policy kept a change back.
     */
    private _delta;
    /**
     * Where a step leaves group `id`, the policy allowing: a read-only drawing
     * stays in the group it is in now, and that group keeps its name. The
     * `order` form is what is applied; the other puts the read-only members
     * last, so a step that differs only in them compares as doing nothing.
     */
    private _place;
    /**
     * Move the model from one snapshot to the other; false when the policy left
     * nothing to move. A step that never did anything still runs, as it always
     * has; one the policy has emptied is skipped, so the press goes on.
     */
    private _applyHistory;
    untracked<T>(fn: () => T): T;
    /** Give every recorded step the host's edit, drawing by drawing and group by group. */
    _takeInHostEdit(): void;
    /**
     * Record a step that is not a drawing edit, a study anchor's move, in the
     * same history, so Undo walks it and the drawings in the order they were
     * made. Like any new edit it clears the redo branch. An `outside` move was
     * written to the settings by someone else (a settings dialog's Pick point):
     * it ends no drawing drag, and a host timeline the steps are handed to saw
     * that write itself, so only this history takes it.
     */
    _recordStep(step: InputAnchorStep, outside?: boolean): void;
    /**
     * Announce a move of the history that changed no drawing, with no ids, so
     * a host's Undo and Redo controls, which refresh on `drawing:change`,
     * follow it. Passes `applied` through.
     */
    private _external;
    _pushUndo(): void;
    /**
     * Open an edit: recorded, or, for a change the history does not hold (a
     * host placing or moving a read-only drawing), not recorded and leaving
     * both branches alone. Either way a drag in progress ends first.
     */
    _begin(record: boolean): void;
    /**
     * What the host does (a policy, a forced call) is its own act and never
     * history's to reverse: `edit` makes the same change to every recorded
     * snapshot, as if it had always been so, and a step left with nothing to do
     * is dropped, so `canUndo` and `canRedo` match what a press would do. The
     * step still being recorded stays whatever it holds so far. `edit` may
     * share live objects, since each snapshot is serialised at once. The
     * host's patches still held back go in first, being older. Both snapshots
     * of every step are parsed and written, which is why a forced move of a
     * read-only drawing is held back rather than paying for this.
     */
    _rebase(edit?: (document: DrawingsDocument) => void): void;
}
