/**
 * The widget's IndexedDB store as the shell holds it: `createIndexedDbWidgetStorage`
 * and the store `persist` uses when the host names none.
 *
 * The store itself (storage-idb.ts) loads when a store is first created
 * (lazy.ts), so a widget that persists nothing never fetches it. Until it
 * arrives its reads and writes wait for it, and listeners added meanwhile are
 * attached once it is there; its journal is the page's synchronous store, as
 * before, so a page going away still has somewhere to put its pending writes.
 * Once it has arrived a store is built at once, as if it had been bundled in.
 */
import { type AsyncStorageLike, type StorageLike } from './context.js';
/** The database the widget keeps its preferences and layouts in when the host names none. Internal. */
export declare const DATABASE = "openalgo-charts-widget";
export interface IndexedDbWidgetStorageOptions {
    /**
     * Where the writes still pending when the page goes away are kept until the
     * next load. Default: the page's `localStorage`. Null keeps no journal, and
     * those writes may be lost with the page.
     */
    journal?: StorageLike | null;
    /**
     * Where earlier releases kept the widget's keys, copied once into a
     * namespace this database has never held. Default: the page's
     * `localStorage`. Null copies nothing.
     */
    migrateFrom?: Storage | null;
}
export interface IndexedDbWidgetStorage extends AsyncStorageLike {
    /**
     * Hear each write that lands: this store's own, and those of any other
     * store over the same database in another tab. Returns the call that stops
     * listening.
     */
    subscribe(listener: (key: string, value: string | null) => void): () => void;
    /** Release the connection and stop listening. Later calls reject. */
    close(): void;
}
/** A store that reads one key as it stands, as every store storage-idb.ts builds does. Internal. */
export type OneKeyStore = AsyncStorageLike & {
    getItem(key: string): Promise<string | null>;
};
/** The IndexedDB store, fetched when the first store is created. Internal. */
export declare const indexedDbPart: import("./lazy.js").LazyPart<typeof import("./storage-idb.js")>;
/**
 * A key-value store for the widget over IndexedDB: one object store of JSON
 * texts under the widget's keys, one transaction per call. Pass the page's
 * `indexedDB`; importing this module needs no browser. The store's code loads
 * as the first store is created (since 2.5.10): calls made before it arrives
 * wait for it.
 *
 * ```ts
 * createWidget(el, { persist: 'desk', storage: createIndexedDbWidgetStorage(indexedDB, 'my-app-charts') });
 * ```
 */
export declare function createIndexedDbWidgetStorage(factory: IDBFactory, name?: string, options?: IndexedDbWidgetStorageOptions): IndexedDbWidgetStorage;
/**
 * The store behind `persist` when the host names none: IndexedDB where the
 * page has it, one connection for every widget on the page, else the page's
 * `localStorage`, else null. On IndexedDB, a database that cannot be read at
 * all falls back to the page's `localStorage` (storage-idb.ts).
 */
export declare function defaultWidgetStore(): StorageLike | AsyncStorageLike | null;
