import { type WorkspaceStorage, type WorkspaceOperationOptions } from './repository.js';
export interface IndexedDbWorkspaceStorage extends WorkspaceStorage {
    /** Release the connection. Existing transactions may finish; new calls reject. */
    close(): Promise<void>;
}
/** A revisioned catalog store: what the workspace, watchlist and drawing-template adapters share. */
export interface IndexedDbCatalogStorage<C extends {
    revision: number;
}> {
    read(namespace: string): Promise<unknown | null>;
    write(namespace: string, catalog: C, expectedRevision: number, options?: WorkspaceOperationOptions): Promise<void>;
    close(): Promise<void>;
}
/**
 * One atomic compare-and-write transaction per catalog, for any catalog kind.
 * `label` names the kind in error messages; `parse` validates both the
 * candidate and the stored value, so a corrupt record is never replaced.
 */
export declare function createIndexedDbCatalogStorage<C extends {
    revision: number;
}>(factory: IDBFactory, databaseName: string, label: string, parse: (input: unknown) => C, conflict: () => Error): IndexedDbCatalogStorage<C>;
/**
 * Browser persistence with one atomic compare-and-write transaction per catalog.
 * Pass the host's indexedDB explicitly; importing this module needs no browser.
 */
export declare function createIndexedDbWorkspaceStorage(factory: IDBFactory, databaseName?: string): IndexedDbWorkspaceStorage;
