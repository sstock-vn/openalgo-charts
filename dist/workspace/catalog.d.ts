/** Storage for one catalog kind. The host must atomically reject writes whose expectedRevision is stale. */
interface CatalogStorage<C> {
    read(namespace: string): Promise<unknown | null>;
    write(namespace: string, catalog: C, expectedRevision: number, options?: {
        signal?: AbortSignal | undefined;
    }): Promise<void>;
}
/** One catalog kind: how a stored catalog is validated, and the error a stale write raises. */
export interface CatalogKind<C> {
    /** Parse the complete catalog; corrupt storage is never replaced. */
    parse(input: unknown): C;
    conflict(): Error;
}
/** The ID factory a repository uses unless given one. */
export declare function randomId(): string;
/** One namespace's catalog, changed one serialized, revision-checked transaction at a time. */
export declare class CatalogQueue<C extends {
    revision: number;
}> {
    private readonly _storage;
    private readonly _kind;
    private readonly _empty;
    readonly namespace: string;
    private readonly _listeners;
    private _queue;
    constructor(_storage: CatalogStorage<C>, namespace: string, _kind: CatalogKind<C>, _empty: () => C);
    load(): Promise<C>;
    subscribe(listener: (catalog: C) => void): () => void;
    transact<T>(mutate: (catalog: C) => T, options?: {
        signal?: AbortSignal | undefined;
        expectedRevision?: number;
    }): Promise<T>;
    private _read;
}
/**
 * Revision-checked storage in memory: for tests, previews and hosts without
 * IndexedDB. Nothing outlives the page. `seed` maps namespaces to catalogs.
 * It keeps the IndexedDB adapter's contract: a stale or skipping write is
 * refused, and a corrupt stored catalog is never replaced.
 */
export declare function createMemoryCatalogStorage<C extends {
    revision: number;
}>(seed: Readonly<Record<string, unknown>>, kind: CatalogKind<C>): CatalogStorage<C>;
export {};
