import type { Chart } from '../index.js';
import { type IndicatorTemplateDocument, type IndicatorTemplateInput, type IndicatorTemplatePayload, type WorkspaceDocument, type WorkspaceKind, type WorkspacePayload } from './documents.js';
import { type CatalogKind } from './catalog.js';
import { type IndicatorTemplateApplyOptions, type IndicatorTemplatePlan } from './template-layout.js';
import type { IndicatorTemplateMode } from './templates.js';
export interface WorkspaceCatalog {
    version: 1;
    revision: number;
    workspaces: WorkspaceDocument[];
    templates: IndicatorTemplateDocument[];
    recentWorkspaceIds: string[];
    activeWorkspaceId: string | null;
    autosave: boolean;
}
export interface WorkspaceOperationOptions {
    /** Cancellation is effective until the storage transaction commits. */
    signal?: AbortSignal | undefined;
    /**
     * Refuse the change with `WorkspaceConflictError` when the catalog has moved
     * past this revision. Pass the revision the change was prepared from, so a
     * layout another session saved in the meantime is never overwritten unseen.
     */
    expectedRevision?: number;
}
export interface WorkspaceOpenOptions extends WorkspaceOperationOptions {
    /** Reject if a grid was prepared from a catalog that has since changed. */
    expectedRevision?: number;
}
/** The host must atomically reject writes whose expectedRevision is stale. */
export interface WorkspaceStorage {
    read(namespace: string): Promise<unknown | null>;
    write(namespace: string, catalog: WorkspaceCatalog, expectedRevision: number, options?: WorkspaceOperationOptions): Promise<void>;
}
export interface WorkspaceRepositoryOptions {
    now?: () => number;
    id?: () => string;
}
/**
 * What a layouts control calls, and nothing more. `WorkspaceRepository`
 * implements it, with `importDocument` and `exportDocument` besides; a host
 * that keeps layouts on its own server can implement it directly. The widget
 * tier takes this contract as a type, so a widget host loads the workspace
 * tier only when it passes one.
 *
 * A change given `expectedRevision` is refused with an error named
 * `WorkspaceConflictError` unless the catalog is at that revision, and a
 * change that commits moves the catalog forward by exactly one revision.
 */
export interface WorkspaceStore {
    load(): Promise<WorkspaceCatalog>;
    /**
     * Called with a detached copy of the catalog after each change this store
     * commits, before that change's promise resolves: a control learns the
     * revision its next change is checked against here. Returns the unsubscribe.
     */
    subscribe(listener: (catalog: WorkspaceCatalog) => void): () => void;
    createWorkspace(name: string, input: WorkspacePayload, options?: WorkspaceOperationOptions): Promise<WorkspaceDocument>;
    saveWorkspace(id: string, input: WorkspacePayload, options?: WorkspaceOperationOptions): Promise<WorkspaceDocument>;
    /** Record the active layout and the recent list. It restores nothing: the caller applies the document. */
    openWorkspace(id: string, options?: WorkspaceOpenOptions): Promise<WorkspaceDocument>;
    createTemplate(name: string, input: IndicatorTemplateInput, options?: WorkspaceOperationOptions): Promise<IndicatorTemplateDocument>;
    saveTemplate(id: string, input: IndicatorTemplateInput, options?: WorkspaceOperationOptions): Promise<IndicatorTemplateDocument>;
    rename(kind: WorkspaceKind, id: string, name: string, options?: WorkspaceOperationOptions): Promise<void>;
    duplicate(kind: WorkspaceKind, id: string, name: string, options?: WorkspaceOperationOptions): Promise<WorkspaceDocument | IndicatorTemplateDocument>;
    remove(kind: WorkspaceKind, id: string, options?: WorkspaceOperationOptions): Promise<void>;
    /** Store the autosave preference. It starts no timer: the control that holds a layout saves it. */
    setAutosave(enabled: boolean, options?: WorkspaceOperationOptions): Promise<void>;
    /**
     * `captureIndicatorTemplate` (since 2.5.10): a chart's studies with their
     * panes and scales, for `createTemplate`. The widget's indicator picker reads
     * it through the store it is given, so the widget tier never loads this tier
     * on its own. Without it the picker saves the plain study list.
     */
    captureIndicatorTemplate?(chart: Chart): IndicatorTemplatePayload;
    /**
     * `planIndicatorTemplateState` (since 2.5.10), for the same reason. The
     * picker offers saved templates only when the store has it: applying one
     * without a plan could lose the chart's panes and scales.
     */
    planIndicatorTemplateState?(chart: Chart, incoming: IndicatorTemplateInput, mode: IndicatorTemplateMode, options?: IndicatorTemplateApplyOptions): IndicatorTemplatePlan;
}
export declare class WorkspaceConflictError extends Error {
    constructor();
}
/** The workspace catalog to the shared queue and memory storage (catalog.ts). Internal. */
export declare const WORKSPACE_CATALOG: CatalogKind<WorkspaceCatalog>;
/** Parse the complete catalog before any mutation; corrupt storage is never replaced. */
export declare function parseWorkspaceCatalog(input: unknown): WorkspaceCatalog;
/**
 * Named configuration with serialized, revision-checked writes. Each change is
 * applied to the catalog as stored at that moment, so an edit made in another
 * session survives; a change given `expectedRevision`, or a write racing
 * another session, is refused as a conflict instead. Create a new repository
 * when the account changes; an in-flight operation keeps its owner.
 */
export declare class WorkspaceRepository implements WorkspaceStore {
    private readonly _catalog;
    private readonly _now;
    private readonly _id;
    constructor(storage: WorkspaceStorage, namespace: string, options?: WorkspaceRepositoryOptions);
    get namespace(): string;
    load(): Promise<WorkspaceCatalog>;
    subscribe(listener: (catalog: WorkspaceCatalog) => void): () => void;
    createWorkspace(name: string, input: WorkspacePayload, options?: WorkspaceOperationOptions): Promise<WorkspaceDocument>;
    saveWorkspace(id: string, input: WorkspacePayload, options?: WorkspaceOperationOptions): Promise<WorkspaceDocument>;
    createTemplate(name: string, input: IndicatorTemplateInput, options?: WorkspaceOperationOptions): Promise<IndicatorTemplateDocument>;
    /** Update reusable study settings without changing the saved template identity. */
    saveTemplate(id: string, input: IndicatorTemplateInput, options?: WorkspaceOperationOptions): Promise<IndicatorTemplateDocument>;
    rename(kind: WorkspaceKind, id: string, name: string, options?: WorkspaceOperationOptions): Promise<void>;
    duplicate(kind: WorkspaceKind, id: string, name: string, options?: WorkspaceOperationOptions): Promise<WorkspaceDocument | IndicatorTemplateDocument>;
    remove(kind: WorkspaceKind, id: string, options?: WorkspaceOperationOptions): Promise<void>;
    openWorkspace(id: string, options?: WorkspaceOpenOptions): Promise<WorkspaceDocument>;
    setAutosave(enabled: boolean, options?: WorkspaceOperationOptions): Promise<void>;
    /**
     * Store a document from outside the catalog: a file, a link, another
     * account. Each drawing's and study's policy is dropped (since 2.7.3), so
     * what it places is the user's own to select, change or delete.
     */
    importDocument(input: unknown, options?: WorkspaceOperationOptions): Promise<WorkspaceDocument | IndicatorTemplateDocument>;
    /** `captureIndicatorTemplate`, as the store member a widget reaches it through. */
    captureIndicatorTemplate(chart: Chart): IndicatorTemplatePayload;
    /** `planIndicatorTemplateState`, as the store member a widget reaches it through. */
    planIndicatorTemplateState(chart: Chart, incoming: IndicatorTemplateInput, mode: IndicatorTemplateMode, options?: IndicatorTemplateApplyOptions): IndicatorTemplatePlan;
    exportDocument(kind: WorkspaceKind, id: string): Promise<string>;
    private _find;
    private _updatedAt;
    private _newId;
    private _insert;
}
