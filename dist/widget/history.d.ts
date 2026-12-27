import type { Chart, SeriesApi } from '../index.js';
import { type DrawingController } from '../draw/index.js';
import { type ChartHistoryChange, type ChartHistoryCommand } from './history-shot.js';
export type { ChartHistoryChange, ChartHistoryCommand } from './history-shot.js';
/** A description of the step an undo or redo would take. */
export interface ChartHistoryStep {
    /** The label a host gave `transact`, `group` or `push`. */
    label?: string;
    changes: readonly ChartHistoryChange[];
}
/** A step that could not be applied. The history has already put the chart back. */
export interface ChartHistoryError {
    direction: 'undo' | 'redo';
    step: ChartHistoryStep;
    error: unknown;
}
export interface ChartHistoryOptions {
    /** The drawing controller whose steps join the timeline. */
    draw?: DrawingController | null;
    /** Most steps kept; the oldest go first. Default 100. */
    limit?: number;
    /** The series whose type and scale are history. Default: the chart's primary series. */
    series?: () => SeriesApi | null;
    /** How the chart type is set, so a host's own bookkeeping runs; given a transform's id for a transformed series. Default: on the series. */
    setChartType?: (type: string) => unknown;
    /** Called when an undo or redo fails. */
    onError?: (error: ChartHistoryError) => void;
}
/**
 * The chart-wide undo and redo coordinator. Build one per chart, give it the
 * drawing controller, and send every undo and redo press through it.
 */
export declare class ChartHistory {
    private _chart;
    private _draw;
    private readonly _opts;
    private readonly _limit;
    private _undo;
    private _redo;
    /** What the chart looked like after the last recorded, applied or ignored change. */
    private _base;
    /** Bumped whenever the baseline moves for a change that is not recorded. */
    private _epoch;
    private _pending;
    private _applying;
    private _ignoring;
    private _restoring;
    private _tx;
    /** The transaction in progress announced an appearance change. */
    private _styled;
    /** The drawings as of the last change the controller reported: the `before` of the next step. */
    private _drawings;
    private _group;
    private _dragging;
    /** A study or pane change seen during a drawing drag, recorded when the drag ends. */
    private _deferred;
    /** Drawings the controller dropped without a step, waiting to learn whether a pane went with them. */
    private _dropped;
    private _orphans;
    private readonly _keys;
    private _nextKey;
    /** Every pane key a capture has held, and the panes among them the host made. */
    private readonly _seen;
    private readonly _hostPanes;
    /**
     * The name each study object goes by in the steps, and the object each name
     * reaches: the one on the chart, or the last one it had, whose policy is the
     * host's latest word on it. Objects, not ids, tell studies apart. A name is
     * kept only while its study is on the chart or something a press can reach
     * names it (`_prune`).
     */
    private readonly _names;
    private readonly _known;
    /** The name of the study that last held each id, for a setting reading an id no study holds now. */
    private readonly _lastNames;
    /** Studies that left the chart by the host's hand: no press brings them back. */
    private readonly _hostRemoved;
    private readonly _listeners;
    private _off;
    /** Gives the drawing controller its study anchor steps back. */
    private _release;
    /** Numbers the names a study holding an id another study held first goes by. */
    private _nextHolder;
    /** `_ready()` as of the last notice. */
    private _heard;
    private _destroyed;
    constructor(chart: Chart, options?: ChartHistoryOptions);
    get isDestroyed(): boolean;
    /**
     * Follow a chart a host rebuilt (and its drawing controller), keeping the
     * timeline. Panes are matched by slot and studies by id, which is what a
     * chart restored from the old one's `getState` keeps. Drawing steps the old
     * controller held are taken back from the drawings either side of them,
     * since the new controller holds none of them. A study the old chart held
     * and the new one does not was left out by the host, and no press brings it back.
     */
    attach(chart: Chart, draw?: DrawingController | null): void;
    canUndo(): boolean;
    canRedo(): boolean;
    /** The step an undo would take, or null. */
    peekUndo(): ChartHistoryStep | null;
    /** The step a redo would take, or null. */
    peekRedo(): ChartHistoryStep | null;
    /** Take back the latest step. False when there was none, or it could not be applied. */
    undo(): boolean;
    /** Apply again the step an undo took back. False when there was none, or it could not be applied. */
    redo(): boolean;
    /**
     * Run `fn` as one step: every change it makes to the chart and its drawings
     * is taken back by one undo. A chart setting (the grid, the status line)
     * and a scale's auto-fit or pinned ratio are read only in a transaction's
     * full capture, so they are recorded only this way; a pane weight or a
     * scale option set outside one is a step of its own, which the chart
     * announces with `layout:change`. Nested calls join the outermost one. A
     * throw still records what `fn` changed before it, then rethrows. An
     * `ignore` inside it is left out of the step, which is taken back on
     * either side of it.
     */
    transact<T>(fn: () => T, label?: string): T;
    /** Record what the transaction changed since it began, or since the last ignore inside it. */
    private _cut;
    /** Measure the chart afresh after a change that is not a step, so no later step takes it in. */
    private _rebase;
    /**
     * Merge everything recorded until the returned function runs into one step:
     * a dialog that previews its edits live, a colour dragged through a picker.
     * A group whose changes cancel out (a dialog's Cancel) leaves no step.
     * Groups nest; the outermost decides.
     */
    group(label?: string): () => void;
    /**
     * Run `fn` as the host's own change rather than a user step: nothing it
     * does to the chart or its drawings is recorded, and no undo or redo takes
     * it back, so a study it removes is never brought back by a press, and a
     * command it pushes is not recorded. The redo branch is kept. Inside a
     * transaction or a group, the step is recorded on either side of it and
     * leaves it alone.
     */
    ignore<T>(fn: () => T): T;
    /** Run `fn` with the drawing controller recording nothing, as the host's own act. */
    private _untracked;
    /**
     * Record a host's own reversible step, for a change the history cannot
     * observe. Inside `ignore`, or while a press is applied, it records nothing:
     * the change is the host's own there.
     */
    push(command: ChartHistoryCommand): void;
    /** Forget every step. The chart is left as it is. In place: a press whose command restores the chart still files its step. */
    clear(): void;
    /** Called after every change to what `canUndo`, `canRedo` or the peeks report. */
    subscribe(listener: () => void): () => void;
    destroy(): void;
    /**
     * Take the study anchor steps of the drawing controller in hand, giving the
     * previous one's back. The controller would otherwise hold each move as a
     * step of its own beside the settings patch recorded here, so one move
     * would need two presses, and a press on the drawing history alone would
     * find a step this timeline had already taken back.
     */
    private _claim;
    /**
     * An anchor move has written its patch: record it now, as the step it is,
     * rather than at the end of the turn, so a control asking `canUndo` right
     * after the release already sees it. Inside a transaction or a group it
     * joins that step as any observed change does.
     */
    private _anchorMoved;
    private _listen;
    private _observe;
    /** Record the change observed since the last capture, now rather than at the end of the turn. */
    private _flush;
    private _drawingChange;
    private _document;
    /**
     * The controller loaded a whole other document (another instrument's
     * drawings, a layout), and cleared its own history. No drawing step or
     * orphan recorded before describes it: taking one back would put a drawing
     * of the other document on this one, a line of one symbol on another. The
     * studies, panes and settings of those steps still describe this chart.
     */
    private _forgetDrawings;
    /** Whether a pane the last capture held has gone from the chart since. */
    private _paneGone;
    /** The controller holding these steps is gone: from now on they are taken back from their documents. */
    private _detachSteps;
    private _takeOrphans;
    private _record;
    private _merge;
    private _closer;
    private _keyOf;
    /**
     * The history's name for a study: its id, unless a study the history knew
     * before held that id and is not this one (the host placed another under
     * an id that came free), which then goes by a name of its own. Told apart
     * by the chart's object for each study, so another study of the same kind
     * under the same id is still another study.
     */
    private _nameOf;
    private _bind;
    /** The id the study a name reaches answers to, or had last. */
    private _liveId;
    /** The policy the host holds now for a study: the one it has on the chart, or had when it left. */
    private _policyOf;
    /** Studies `before` held and `after` does not, gone by the host's hand: no press brings them back. */
    private _took;
    /**
     * Forget every study and pane that is off the chart and that nothing a press
     * can reach names: a step on either branch, what an open group holds aside
     * to give back, the open transaction's start, and the baseline the next step
     * is measured from. The names otherwise outlive the step limit, one for
     * every study the chart ever had, and each study object held keeps what it
     * computed alive. Run whenever steps are recorded, trimmed or dropped, and
     * when an `ignore` ends.
     */
    private _prune;
    /** The chart as it is now, as the rules read it. */
    private _view;
    private _series;
    private _shot;
    private _peek;
    /**
     * The step as it was made, in what a press would still change: the
     * policies the studies hold now leave out what they keep.
     */
    private _describe;
    /**
     * The stretches a press would walk, in the order it walks them (newest
     * first for an undo), each from where it left the chart back to where it
     * found it, with what the chart lets it change now. Each is read against
     * the chart the stretches before it in the press leave, so a later one
     * whose stack the chart holds now still puts back the stack an earlier one
     * changes. One the policies leave nothing to do is left out.
     */
    private _moves;
    /** `view` as `_apply` leaves the chart once it has made it look like `to` in what `d` reaches. */
    private _project;
    /**
     * One pane's stack put into the order `to` records, over the studies both
     * hold, the rest keeping their rows; null when that is the order it has.
     * `blocked` when two studies that may not move (`movable: false`) would
     * trade places: another study may pass one, as the chart lets it, but
     * nothing moves one past another.
     */
    private _plan;
    /** Whether a press would find anything to do in this step. */
    private _reachable;
    private _move;
    private _run;
    /** Put back what a failed press had changed, as far as it can be. */
    private _rollback;
    /** The chart settings a linked chart follows, as the chart reads now. */
    private _look;
    /** Ask the drawing controller to take each step back (or again), newest first for an undo. */
    private _drawSteps;
    /** Someone moved along the drawing branches directly: follow, so the next press is not out of step. */
    private _follow;
    private _restoreOrphans;
    private _slot;
    /**
     * The study on the chart a step names: the object the name reaches, while
     * the chart holds it. A study the host placed under an id that came free is
     * another object, of whatever kind, and is left alone rather than taken for
     * the one the step means.
     */
    private _find;
    /** What the chart `view` describes lets a step do (see `diff`). */
    private _rulesFor;
    /** What the chart as it is now lets a step do. */
    private get _rules();
    /** Make the chart look like `to` in everything `d` reaches, and nothing else. */
    private _apply;
    /**
     * Bring a study back under the instance id it had, so the studies reading
     * it and the alerts naming it find it again, with the policy its host holds
     * now: the one the study last had on the chart, never an older one the step
     * captured. A study the host placed under that id since, of whatever kind,
     * holds it and is another study, so this one comes back under a fresh id
     * with the settings the step gives it: every step that names it and the
     * studies `to` has reading it follow, and the holder is left as it is.
     */
    private _add;
    private _liveSettings;
    /** The settings keys, visibility and scale assignment a step changed on one study. */
    private _fit;
    /**
     * Put the panes `to` knows into its order, one adjacent move at a time,
     * leaving any pane it does not know (a host's own, added since) in its slot.
     */
    private _arrange;
    /**
     * Put each pane's studies back into `to`'s stacking order, where no two
     * studies that may not move would have to trade places. One that may not
     * move is never moved by a call of its own: another study passes it, as the
     * chart lets it.
     */
    private _stack;
    /** One pane's axes as `p` has them, in the fields `only` names per scale, or every field for a pane brought back. */
    private _axes;
    /** The structure a step promises: each study it reaches present or gone, on its pane, and the panes in order. */
    private _check;
    private _notify;
    /** What an undo and a redo would do, as `subscribe` reports it: the two peeks, null when a press would do nothing. */
    private _ready;
    private _notifyIfMoved;
}
