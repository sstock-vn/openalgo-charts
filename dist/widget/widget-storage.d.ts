/** The three calls the widget makes on a synchronous store. `localStorage` satisfies it. */
export interface StorageLike {
    getItem(key: string): string | null;
    setItem(key: string, value: string): void;
    removeItem(key: string): void;
}
/**
 * A store whose calls settle later, as IndexedDB's do. The widget reads a
 * namespace from it once (`entries`) and answers every later read from that
 * copy, so its own reads stay synchronous; writes follow behind. Having an
 * `entries` method is what marks a store as asynchronous.
 */
export interface AsyncStorageLike {
    /** Every stored key that starts with `prefix`, with its value. */
    entries(prefix: string): Promise<ReadonlyArray<readonly [key: string, value: string]>>;
    /**
     * What the store holds under one key now, or null. Optional: without it
     * the widget reads that key through `entries`. The widget reads a key
     * again just before it writes a value another tab may be changing too
     * (each instrument's drawings), to merge its change into what is there.
     * Since 2.7.3.
     */
    getItem?(key: string): Promise<string | null>;
    setItem(key: string, value: string): Promise<void>;
    removeItem(key: string): Promise<void>;
    /**
     * A synchronous store the writes still pending are copied to when the page
     * goes away, and read back by the next `load`, because an asynchronous
     * write started as a page closes may never land. Without one, those writes
     * are lost with the page.
     */
    readonly journal?: StorageLike | null | undefined;
    /**
     * Hear each change other users of the store make once it has landed:
     * another tab on the same database, or another widget on the page. The
     * widget keeps its copy of the namespace current with it, as a synchronous
     * store's reads are, so an instrument whose drawings another tab changed
     * opens with them rather than overwriting them with an older copy. A null
     * value is a removal. Returns the call that stops listening. Without it,
     * the copy knows only what it read at load and what it wrote itself.
     */
    subscribe?(listener: (key: string, value: string | null) => void): () => void;
}
/** A write or a read an asynchronous store refused, as `WidgetStorageOptions.onError` receives it. */
export interface WidgetStorageError {
    /**
     * `load` when the namespace could not be read, after which the session
     * keeps its changes in memory only, since writing could overwrite what was
     * never read; `write` or `remove` for one key, which is tried again with
     * the next change or `flush`.
     */
    operation: 'load' | 'write' | 'remove';
    /** The full key, or the namespace prefix for `load`. */
    key: string;
    error: unknown;
}
export interface WidgetStorageOptions {
    /** Called for each failure of an asynchronous store. The widget shows it on its status line. */
    onError?: (error: WidgetStorageError) => void;
}
/** Every key the widget writes sits under this prefix, so a host on the same origin cannot collide. */
export declare const STORAGE_PREFIX = "oac-widget:";
/** One key's values merged: what this copy started from, what it has, and what the store holds. */
type WidgetStorageMerge = (base: unknown, ours: unknown, theirs: unknown) => unknown;
/**
 * Merge, rather than overwrite, the value of each name `merge` covers when
 * another writer (another tab, or another widget on the page) may change it
 * too. Each such write is read again from the store and merged into what it
 * holds as it goes out, with no other writer of that key in between, and so
 * is a journaled one the store moved past meanwhile. Set before `load`.
 * Internal: the widget's drawings and the chart grid's.
 */
export declare function mergeOnCommit(storage: WidgetStorage, merge: (name: string) => WidgetStorageMerge | null): void;
/**
 * `flush` for a page or a widget going away: journaled the same way, and
 * then every change written in this call, merged names too, rather than
 * behind a wait for a lock and a fresh read that a page being torn down may
 * never finish. Internal: the widget's and the chart grid's pagehide,
 * hidden page and destroy.
 */
export declare function flushLeaving(storage: WidgetStorage): void;
/**
 * Namespaced JSON storage that never throws: a private window, a full quota
 * or a blocked store all read as "nothing saved" and write as "not kept".
 *
 * Over a synchronous store every call goes straight through. Over an
 * asynchronous one, `get`, `set` and `remove` work on a copy of the namespace
 * in memory: `load` fills it once, and each change is sent behind it, the
 * changes to one key made within one task coalesced into one write. A write
 * made before `load` settles waits for it and wins over the stored value,
 * because it is the newer of the two. A store that can say so (`subscribe`)
 * keeps the copy current with the writes other tabs land, as a synchronous
 * store's reads always were, until `close`. A name its owner merges
 * (`mergeOnCommit`) is merged into what the store holds as it is written,
 * rather than written over it.
 */
export declare class WidgetStorage {
    private readonly _store;
    private readonly _async;
    private readonly _ns;
    private readonly _journalKey;
    private readonly _onError;
    /** The asynchronous namespace as last read or written, by full key, as JSON text. */
    private readonly _mirror;
    /** Changes not sent yet, by full key: the text, or null for a remove. */
    private readonly _pending;
    /** Changes sent and not settled yet. */
    private readonly _sending;
    /** Changes the store refused, sent again with the next change or flush. */
    private readonly _refused;
    /**
     * For each key with a change that has not landed, what the store held
     * before it as far as this copy knows (null for nothing): the base a merge
     * tells this copy's change from another writer's by, and what the journal
     * records, so the next page can tell whether the store moved on since.
     * Over a synchronous store, for a merged name, what this copy last read or
     * wrote.
     */
    private readonly _base;
    /**
     * For a merged key with a change of this copy's out, what another writer
     * landed meanwhile, which reads do not answer with: a change written at
     * once as the page goes away is merged into it.
     */
    private readonly _theirs;
    /** How many times each key was written at once since (`_leave`): a merged write waiting for its lock then writes nothing. */
    private readonly _overtaken;
    private _loading;
    private _loaded;
    private _memoryOnly;
    private _drain;
    private _queued;
    private _journaled;
    /** Changes other users made, heard while the namespace was being read, applied over what it returned. */
    private readonly _heard;
    private _unsubscribe;
    private _closed;
    private readonly _listeners;
    /** Stops hearing the page's storage events, over a synchronous store someone subscribed to. */
    private _offPage;
    constructor(namespace: string, store: StorageLike | AsyncStorageLike | null, options?: WidgetStorageOptions);
    key(name: string): string;
    get(name: string): unknown;
    /** True when the write landed; over an asynchronous store, when it was taken to be sent. */
    set(name: string, value: unknown): boolean;
    /**
     * True when the removal landed; over an asynchronous store, when it was
     * taken to be sent. A refused removal reads as false, as a refused write
     * does, so the caller can keep what it deleted rather than see it return.
     */
    remove(name: string): boolean;
    /** Whether writes can land at all. */
    get enabled(): boolean;
    /** Whether reads answer from what is stored: always over a synchronous store, once `load` has settled over an asynchronous one. */
    get loaded(): boolean;
    /**
     * Read the namespace from an asynchronous store, once; later calls return
     * the same promise. Settles at once over a synchronous store. Never
     * rejects: a store that fails or does not answer within a few seconds is
     * reported through `onError`, and the session then runs on memory.
     */
    load(): Promise<void>;
    /**
     * Stop following the changes other users of an asynchronous store make.
     * Changes already taken are still sent. The widget calls it when it is
     * destroyed; a copy nobody reads again need not follow the store.
     */
    close(): void;
    /**
     * Hear each change another user of the store makes to a key of this
     * namespace, by the key's name, once reads answer with it, for a caller
     * that keeps a state of its own read from the store: what the copy of an
     * asynchronous store follows (`AsyncStorageLike.subscribe`), or the storage
     * event the page fires when its own `localStorage` is the store. A key this
     * copy has changed and not seen land is not heard, since its own value goes
     * out after. Returns the call that stops listening; `close` stops every
     * listener. Since 2.7.3.
     */
    subscribe(listener: (name: string) => void): () => void;
    /**
     * Send every change made so far now, and settle once each has landed or
     * failed. Before the sends it copies them to the store's journal, which
     * keeps them for the next page when this one goes before they land. Never
     * rejects. A merged name (`mergeOnCommit`) waits for its key's lock and a
     * fresh read; the widget's own leaving sends everything at once instead.
     */
    flush(): Promise<void>;
    /**
     * `text` into a synchronous store: for a merged name another writer
     * changed since this copy last read or wrote it, merged into what it holds,
     * and then told as another writer's change is, so a caller that keeps a
     * state of its own takes the other writer's part.
     */
    private _write;
    private _queue;
    private _requeue;
    private _read;
    /**
     * One sender at a time, in batches: a key is not sent again while its last
     * write is out, so a newer value always lands after an older one. The
     * journal goes once everything it held has landed.
     */
    private _send;
    /**
     * Send one change, settling with the text written. A name another writer
     * may change too (`mergeOnCommit`) is read again and this copy's change
     * merged into what the store holds, holding the key's lock from the read
     * to the write, so a second writer reads what the first wrote: two changes
     * made before either landed both stay. Once the write has landed it is no
     * longer out: another writer's heard from then on is the newer (`_hear`).
     */
    private _commit;
    /** `text` of `key` has landed: no longer out, unless a newer change of it is (`_hear`). */
    private _out;
    /** The changes `batch` sent, settled: landed, or refused and kept to send again. */
    private _settled;
    /**
     * Everything not landed, journaled, then written in this call (`flushLeaving`):
     * a merged name into what another writer was heard to land meanwhile
     * (`_theirs`), since there is no time to read the store again. A merged
     * write still waiting for its lock then writes nothing, so an older value
     * never lands over this one. Before the namespace is read nothing is sent,
     * and the journal keeps it.
     */
    private _leave;
    /**
     * A change landed as `written`. With nothing newer to send, the key's base
     * goes, and a merge that brought another writer's changes in is what reads
     * answer from now, and is told as theirs is, unless a newer write another
     * writer landed since has taken its place already.
     */
    private _landed;
    private _mergeFor;
    /**
     * A journaled change the store moved past since the journal was written:
     * the store already holds it, or another writer's newer value, which
     * stays, or for a merged name both, merged. Undefined for nothing to replay.
     */
    private _replayOver;
    /**
     * A change another user of the store made, once it landed. A key this copy
     * has changed and not seen land keeps its own value: that write goes out
     * after, so it is the one the store keeps, or for a merged name the one
     * merged into it.
     */
    private _hear;
    private _tell;
    /**
     * Each change with what the store may hold without another writer having
     * moved it on (`was`), where this copy knows: what it held before, and each
     * value of this copy's that is out. A journal whose writes landed, and that
     * could be neither removed nor emptied after, is then not replayed over the
     * newer values another writer stored since (`_replayOver`).
     */
    private _writeJournal;
    /**
     * Everything the journal held has landed. One that cannot be removed is
     * emptied instead: left whole, the next page would replay its values over
     * every newer write that landed since. One that can be neither is tried
     * again when the next send settles.
     */
    private _dropJournal;
    private _report;
}
/**
 * Another tab's change to `storage` under `prefix`, from the storage event
 * the page fires for it, which only the page's own web storage does: a
 * synchronous store has no other way to say so. Returns the call that stops
 * listening. Internal, shared with storage-idb.ts.
 */
export declare function storageEvents(storage: StorageLike, prefix: string, heard: (key: string, value: string | null) => void): () => void;
/** The page's `localStorage` when it exists and works, else null. */
export declare function defaultStorage(): StorageLike | null;
export {};
