import { type IndexedDbCatalogStorage } from './indexed-db.js';
/** One level of a Fibonacci-family ladder, as `style.levels` holds it. */
export interface DrawingTemplateLevel {
    ratio: number;
    color?: string;
    enabled?: boolean;
    label?: string;
}
/** A settings value: what a schema field of any kind stores. */
export type DrawingTemplateValue = string | number | boolean | DrawingTemplateLevel[];
/** Settings by schema path, as `readDrawingSettings` returns them. */
export type DrawingTemplateValues = Record<string, DrawingTemplateValue>;
/** A saved look for one tool. */
export interface DrawingTemplate {
    id: string;
    name: string;
    /** The drawing tool id the template was saved from, and the only tool it is offered for. */
    tool: string;
    values: DrawingTemplateValues;
    createdAt: number;
    updatedAt: number;
}
/** The look a tool's new drawings start with. At most one per tool. */
export interface DrawingToolDefault {
    tool: string;
    values: DrawingTemplateValues;
    updatedAt: number;
}
export interface DrawingTemplateCatalog {
    version: 1;
    revision: number;
    templates: DrawingTemplate[];
    defaults: DrawingToolDefault[];
}
export interface DrawingTemplateOperationOptions {
    /** Cancellation is effective until the storage transaction commits. */
    signal?: AbortSignal | undefined;
    /** Refuse the change when the catalog has moved past this revision. */
    expectedRevision?: number;
}
/** The host must atomically reject writes whose expectedRevision is stale. */
export interface DrawingTemplateStorage {
    read(namespace: string): Promise<unknown | null>;
    write(namespace: string, catalog: DrawingTemplateCatalog, expectedRevision: number, options?: DrawingTemplateOperationOptions): Promise<void>;
}
export interface DrawingTemplateRepositoryOptions {
    now?: () => number;
    id?: () => string;
}
/**
 * What the widget calls, and nothing more. `DrawingTemplateRepository`
 * implements it; a host that keeps templates on its own server can implement
 * it directly instead.
 */
export interface DrawingTemplateStore {
    load(): Promise<DrawingTemplateCatalog>;
    /** Called after each change this store commits, before that change's promise resolves. Returns the unsubscribe. */
    subscribe(listener: (catalog: DrawingTemplateCatalog) => void): () => void;
    /**
     * Save `values` under `name` for `tool`. A template of the same tool whose
     * name matches (ignoring case and outer spaces) takes the new values and
     * keeps its identity, so saving twice under one name never makes two.
     */
    saveTemplate(name: string, tool: string, values: DrawingTemplateValues, options?: DrawingTemplateOperationOptions): Promise<DrawingTemplate>;
    renameTemplate(id: string, name: string, options?: DrawingTemplateOperationOptions): Promise<DrawingTemplate>;
    removeTemplate(id: string, options?: DrawingTemplateOperationOptions): Promise<void>;
    /** The look new drawings of `tool` start with; null forgets it, and the tool's own look returns. */
    setDefault(tool: string, values: DrawingTemplateValues | null, options?: DrawingTemplateOperationOptions): Promise<void>;
}
export declare class DrawingTemplateConflictError extends Error {
    constructor();
}
/** Validate a template's values: bounded, schema-shaped paths, no drawing content. */
export declare function parseDrawingTemplateValues(input: unknown): DrawingTemplateValues;
/** Parse the complete catalog before any mutation; corrupt storage is never replaced. */
export declare function parseDrawingTemplateCatalog(input: unknown): DrawingTemplateCatalog;
/**
 * Drawing templates and tool defaults with serialized, revision-checked
 * writes. Each change is applied to the catalog as stored at that moment, so
 * a template saved in another session survives; only a write racing it is
 * refused, as a conflict. Create a new repository when the account changes.
 */
export declare class DrawingTemplateRepository implements DrawingTemplateStore {
    private readonly _catalog;
    private readonly _now;
    private readonly _id;
    constructor(storage: DrawingTemplateStorage, namespace: string, options?: DrawingTemplateRepositoryOptions);
    get namespace(): string;
    load(): Promise<DrawingTemplateCatalog>;
    subscribe(listener: (catalog: DrawingTemplateCatalog) => void): () => void;
    saveTemplate(name: string, tool: string, values: DrawingTemplateValues, options?: DrawingTemplateOperationOptions): Promise<DrawingTemplate>;
    renameTemplate(id: string, name: string, options?: DrawingTemplateOperationOptions): Promise<DrawingTemplate>;
    removeTemplate(id: string, options?: DrawingTemplateOperationOptions): Promise<void>;
    setDefault(tool: string, values: DrawingTemplateValues | null, options?: DrawingTemplateOperationOptions): Promise<void>;
    private _find;
    private _later;
    private _newId;
}
/**
 * Revision-checked storage in memory: for tests, previews and hosts without
 * IndexedDB. Nothing outlives the page. `seed` maps namespaces to catalogs.
 */
export declare function createMemoryDrawingTemplateStorage(seed?: Readonly<Record<string, unknown>>): DrawingTemplateStorage;
export type IndexedDbDrawingTemplateStorage = IndexedDbCatalogStorage<DrawingTemplateCatalog> & DrawingTemplateStorage;
/**
 * Browser persistence with one atomic compare-and-write transaction per
 * catalog, the contract the workspace and watchlist adapters keep. Pass the
 * host's indexedDB explicitly; importing this module needs no browser.
 */
export declare function createIndexedDbDrawingTemplateStorage(factory: IDBFactory, databaseName?: string): IndexedDbDrawingTemplateStorage;
