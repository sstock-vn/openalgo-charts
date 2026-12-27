import type { InstrumentKey } from '../index.js';
import { type IndexedDbCatalogStorage } from './indexed-db.js';
/** One saved instrument. Both parts are opaque: never case-folded or parsed. */
export type WatchlistEntry = InstrumentKey;
export interface Watchlist {
    id: string;
    name: string;
    entries: WatchlistEntry[];
    createdAt: number;
    updatedAt: number;
}
export interface WatchlistCatalog {
    version: 1;
    revision: number;
    lists: Watchlist[];
    activeListId: string | null;
}
export interface WatchlistOperationOptions {
    /** Cancellation is effective until the storage transaction commits. */
    signal?: AbortSignal | undefined;
    /**
     * Refuse the change when the catalog has moved past this revision. Pass the
     * revision a position-based edit (a move) was computed from, so it cannot
     * land on a list another session has reordered.
     */
    expectedRevision?: number;
}
/** The host must atomically reject writes whose expectedRevision is stale. */
export interface WatchlistStorage {
    read(namespace: string): Promise<unknown | null>;
    write(namespace: string, catalog: WatchlistCatalog, expectedRevision: number, options?: WatchlistOperationOptions): Promise<void>;
}
export interface WatchlistRepositoryOptions {
    now?: () => number;
    id?: () => string;
}
/**
 * What a watchlist panel calls, and nothing more. `WatchlistRepository`
 * implements it, with `duplicateList` besides; a host with its own
 * server-side lists can implement it directly instead.
 */
export interface WatchlistStore {
    load(): Promise<WatchlistCatalog>;
    /**
     * Called after each change this store commits, before that change's promise
     * resolves, as `WatchlistRepository` does: the panel computes a following
     * move from the catalog delivered here. Returns the unsubscribe.
     */
    subscribe(listener: (catalog: WatchlistCatalog) => void): () => void;
    createList(name: string, entries?: readonly WatchlistEntry[], options?: WatchlistOperationOptions): Promise<Watchlist>;
    renameList(id: string, name: string, options?: WatchlistOperationOptions): Promise<Watchlist>;
    removeList(id: string, options?: WatchlistOperationOptions): Promise<void>;
    setActiveList(id: string | null, options?: WatchlistOperationOptions): Promise<void>;
    addEntry(id: string, entry: WatchlistEntry, options?: WatchlistOperationOptions & {
        index?: number;
    }): Promise<Watchlist>;
    removeEntry(id: string, entry: WatchlistEntry, options?: WatchlistOperationOptions): Promise<Watchlist>;
    moveEntry(id: string, entry: WatchlistEntry, index: number, options?: WatchlistOperationOptions): Promise<Watchlist>;
}
export declare class WatchlistConflictError extends Error {
    constructor();
}
/**
 * The identity of an entry as one string. JSON of the pair rather than a
 * joined "exchange:symbol", because an opaque symbol may itself contain the
 * separator and two different instruments would then share a key.
 */
export declare function watchlistKey(entry: InstrumentKey): string;
/** Parse the complete catalog before any mutation; corrupt storage is never replaced. */
export declare function parseWatchlistCatalog(input: unknown): WatchlistCatalog;
/**
 * Named symbol lists with serialized, revision-checked writes. Each change is
 * applied to the catalog as stored at that moment, so an edit made in another
 * session survives; only a write racing it is refused, as a conflict. Create a
 * new repository when the account changes.
 */
export declare class WatchlistRepository implements WatchlistStore {
    private readonly _catalog;
    private readonly _now;
    private readonly _id;
    constructor(storage: WatchlistStorage, namespace: string, options?: WatchlistRepositoryOptions);
    get namespace(): string;
    load(): Promise<WatchlistCatalog>;
    subscribe(listener: (catalog: WatchlistCatalog) => void): () => void;
    createList(name: string, entries?: readonly WatchlistEntry[], options?: WatchlistOperationOptions): Promise<Watchlist>;
    renameList(id: string, name: string, options?: WatchlistOperationOptions): Promise<Watchlist>;
    duplicateList(id: string, name: string, options?: WatchlistOperationOptions): Promise<Watchlist>;
    removeList(id: string, options?: WatchlistOperationOptions): Promise<void>;
    setActiveList(id: string | null, options?: WatchlistOperationOptions): Promise<void>;
    addEntry(id: string, entry: WatchlistEntry, options?: WatchlistOperationOptions & {
        index?: number;
    }): Promise<Watchlist>;
    removeEntry(id: string, entry: WatchlistEntry, options?: WatchlistOperationOptions): Promise<Watchlist>;
    moveEntry(id: string, entry: WatchlistEntry, index: number, options?: WatchlistOperationOptions): Promise<Watchlist>;
    private _find;
    private _touch;
    private _position;
    private _index;
    private _newId;
}
/**
 * Revision-checked storage in memory: for tests, previews and hosts without
 * IndexedDB. Nothing outlives the page. `seed` maps namespaces to catalogs.
 */
export declare function createMemoryWatchlistStorage(seed?: Readonly<Record<string, unknown>>): WatchlistStorage;
export type IndexedDbWatchlistStorage = IndexedDbCatalogStorage<WatchlistCatalog> & WatchlistStorage;
/**
 * Browser persistence with one atomic compare-and-write transaction per
 * catalog, the same contract the workspace adapter keeps. Pass the host's
 * indexedDB explicitly; importing this module needs no browser.
 */
export declare function createIndexedDbWatchlistStorage(factory: IDBFactory, databaseName?: string): IndexedDbWatchlistStorage;
