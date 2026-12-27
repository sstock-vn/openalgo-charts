/**
 * The layouts controller: which saved layout a widget or a grid holds, the
 * catalog revision its writes are checked against, whether the chart has
 * moved away from what was saved, and the autosave that writes it back. It
 * builds no DOM: a menu drives it and renders its state.
 *
 * It takes a `WorkspaceStore` (the workspace tier's `WorkspaceRepository`, or
 * a host's own) and imports that tier as types only, so a widget host loads
 * the workspace bundle only when it hands a store over.
 */
import type { WorkspaceCatalog, WorkspaceDocument, WorkspacePayload, WorkspaceStore } from '../workspace/index.js';
/** What showing a layout did: `reason` says why nothing changed. */
export interface LayoutApplyReport {
    applied: boolean;
    reason?: string;
}
/**
 * The widget or grid a controller saves and restores. A grid is
 * `{ capture: () => grid.getWorkspace(), apply: p => grid.applyWorkspace(p) }`.
 */
export interface LayoutTarget {
    /** The target as it stands, as a portable workspace payload. */
    capture(): WorkspacePayload;
    /**
     * Show a saved layout, or change nothing and say why. The controller also
     * puts the previous layout back through it when the store refuses to
     * record the new one, so a refused apply must leave the target untouched.
     */
    apply(payload: WorkspacePayload): LayoutApplyReport;
    /** Called on each change the user makes. Without it the host calls `changed()`. Returns the unsubscribe. */
    subscribe?(listener: () => void): () => void;
    /**
     * True while the target shows something other than the layout the user is
     * building, as a chart does during a replay: its bars stop at a moment in
     * the past and a replay may change the view on every step. Autosave waits
     * and `open` is refused until it turns false, which the target announces
     * through its `subscribe` listener (or the host through `changed()`). A
     * save the user asks for still goes through. Since 2.5.10.
     */
    suspended?(): boolean;
}
/**
 * `off` while the catalog's autosave preference is off or no layout is held;
 * otherwise `pending` (a change waits for the quiet period), `saving`,
 * `saved` (the stored layout matches the target) or `failed` (the last write
 * of this layout failed, or it conflicts; autosave waits for a save, a
 * reload or, for a conflict, the user's choice).
 */
export type LayoutAutosaveStatus = 'off' | 'pending' | 'saving' | 'saved' | 'failed';
export interface LayoutsState {
    /** The newest catalog the controller has seen: its own copy, to read and not change. Null until the first load. */
    catalog: WorkspaceCatalog | null;
    /** The saved layout the target was opened from or last saved to; null for none. */
    layoutId: string | null;
    /**
     * The revision the next write into the held layout is checked against;
     * null until the first load. It trails `catalog.revision` while the held
     * layout conflicts, so that write is refused rather than laid over a
     * version nobody here has seen.
     */
    revision: number | null;
    /** The target differs from its layout. Checked when changes settle and by `flush()`; false with no layout. */
    dirty: boolean;
    /** A layout operation (anything but an autosave) is queued or running. */
    busy: boolean;
    /** The target is suspended (`LayoutTarget.suspended`): autosave waits and `open` is refused. Since 2.5.10. */
    suspended: boolean;
    /**
     * The held layout was changed or deleted in another session, or by another
     * control on the page, since this controller last opened or saved it, and
     * a write into it was refused or a reload found it so. `save()` and
     * autosave are refused until `overwrite()`, `saveAs()` or `open()` settles
     * it; a reload clears it only when it finds the layout as this controller
     * left it.
     */
    conflict: boolean;
    autosave: LayoutAutosaveStatus;
    /** Why the last operation or autosave failed; null after a success. */
    error: unknown;
}
export interface LayoutsControllerOptions {
    /**
     * Quiet time in ms after the last change before the target is compared
     * with its layout and autosaved. Default 1000; a value that is not a
     * finite number takes the default.
     */
    autosaveDelay?: number;
}
/**
 * Operations run one at a time, in call order, each checked against the
 * revision the previous one left, so a burst of clicks never interleaves.
 *
 * A write the store refuses because the catalog moved (another tab, another
 * control on the page) is tried again on the newer catalog when what it acts
 * on is unchanged there: the held layout for a save, the named layout for
 * rename, duplicate, remove and open. Only a change to that is a conflict.
 */
export interface LayoutsController {
    readonly store: WorkspaceStore;
    state(): LayoutsState;
    /** Called after the state changes. Returns the unsubscribe. */
    subscribe(listener: (state: LayoutsState) => void): () => void;
    /**
     * Read the catalog again, and resolve with a copy of it. The target is not
     * touched. A paused autosave resumes, unless the held layout conflicts.
     * After a page load, `open(catalog.activeWorkspaceId)` continues on the
     * layout that was active.
     */
    reload(): Promise<WorkspaceCatalog>;
    /**
     * Show a saved layout and record it as active and recent, unless it already
     * is. A change still waiting for the quiet period is autosaved into the
     * layout being left first; when that write fails this rejects and changes
     * nothing, and opening again goes ahead without it. A refused apply
     * resolves with its report and leaves the target and the held layout as
     * they were; when the store refuses the record, the previous layout goes
     * back on the target and this rejects. It rejects too while the target is
     * suspended.
     */
    open(id: string): Promise<LayoutApplyReport>;
    /** Write the target into the held layout. Rejects when no layout is held, and while it conflicts. */
    save(): Promise<WorkspaceDocument>;
    /** Save the target as a new layout, which becomes the held, active one. */
    saveAs(name: string): Promise<WorkspaceDocument>;
    /** Reload, then write the target over the held layout, whatever another session saved there. */
    overwrite(): Promise<WorkspaceDocument>;
    rename(id: string, name: string): Promise<void>;
    duplicate(id: string, name: string): Promise<WorkspaceDocument>;
    /** Delete a saved layout. Deleting the held one leaves the target as it is, holding none. */
    remove(id: string): Promise<void>;
    setAutosave(enabled: boolean): Promise<void>;
    /** Tell the controller the target may have changed, for a target without `subscribe`. */
    changed(): void;
    /** Compare the target with its layout now, autosave if due, and wait for every queued operation. */
    flush(): Promise<void>;
    /** Stop listening. A queued operation rejects; a pending autosave is dropped, so `flush()` first to keep it. */
    destroy(): void;
}
/** Drive `target`'s saved layouts through `store`. Call `reload()` or any operation to load the catalog. */
export declare function createLayoutsController(store: WorkspaceStore, target: LayoutTarget, options?: LayoutsControllerOptions): LayoutsController;
