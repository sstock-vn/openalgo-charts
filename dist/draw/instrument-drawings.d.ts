/**
 * Drawings per instrument: one drawing document for each instrument a chart
 * shows, kept in a store the host chooses, and swapped as the chart moves
 * from one instrument to another.
 *
 * A trader's levels belong to the symbol they were drawn on. The controller
 * holds one document and knows nothing of instruments (the engine has no
 * instrument concept), so without this a trend line drawn on one symbol stays
 * on screen for every symbol loaded after it, and deleting it anywhere
 * deletes it everywhere.
 *
 * The rules this keeps, each of which a host would otherwise have to get right
 * on its own:
 *
 * - **The instrument comes from the chart's data context.** A `data:context`
 *   naming another symbol or exchange saves the outgoing document and loads
 *   the incoming one, in the same turn, so nothing that listens after it (an
 *   alert, a link group) ever sees one instrument's drawings under another's
 *   name. An interval or a data variant is the same instrument, and a context
 *   that names no instrument changes nothing.
 * - **A swap is not an edit.** It records no undo step, and it clears the
 *   drawing undo history the way any `fromJSON` does: a step taken on one
 *   instrument describes that instrument's drawings, and taking it back on
 *   another would put one of them there. A drag in progress is put back first
 *   and a shape half placed is dropped, with the tool left armed.
 * - **The whole document swaps**, drawings pinned to the viewport included: a
 *   group or a stacking order can span both spaces, and a note pinned to the
 *   screen is nearly always about the instrument on it. Transient drawings
 *   (`policy.persistent` false) are the host's and are not saved; a host
 *   keeping one per instrument places it again after the swap.
 * - **Every committed change is written at once**, only when the saved
 *   document actually changed, so a reload loses nothing and a stream of
 *   updates to transient drawings writes nothing. An instrument left with no
 *   drawings has its entry removed rather than an empty one kept.
 * - **A write keeps what another writer stored.** Two pages on one store and
 *   one instrument each hold the document they last read. Before writing,
 *   the stored document is read again: what this chart added, changed or
 *   deleted since it last read or wrote it goes in as it has it, and every
 *   other drawing stays as the store has it, so the later writer erases
 *   neither the other's drawings nor its deletions. A store whose writes
 *   land later does the same once more as each write lands
 *   (`InstrumentDrawings.merge`), since two writes can be made before either
 *   has landed.
 * - **A drawing stays on its pane.** Panes are slots, and a study removed or
 *   moved while an instrument is off screen shifts them under its document.
 *   Each document is written with the panes it was drawn on (`panes`: the
 *   price pane as null, any other by its studies, each by id and kind), and
 *   is put back on those panes wherever they stand now when it is read,
 *   which a chart that reports its panes and studies allows. A pane whose
 *   studies have all gone takes its drawings with it, unless a pane of the
 *   same kinds of study stands where it was (the same template applied
 *   again): another study put in its place is not given them. A layout
 *   restored over drawings that carry their panes, as `document` returns
 *   them, puts them on the panes their studies hold once it has landed.
 * - **A store that fails loses nothing for the session.** A refused write is
 *   reported through `onError` and the document is held in memory, read back
 *   from there, and written again with the next change.
 * - **Anything else that replaces the whole document** (a host's `fromJSON`,
 *   a chart layout restored) is the current instrument's new document, and is
 *   written as such.
 * - **A stored document of an earlier version is read through the migration**
 *   and written back only when something in it changes, in the version that
 *   holds it then: a version 2 document stays version 2 until a drawing in it
 *   is given an interval range, and a version 3 one keeps its ranges.
 *
 * The store is synchronous on purpose: a swap happens inside the context
 * change, and an answer arriving later would land one instrument's drawings
 * on whatever the chart shows by then. A host whose drawings live on a
 * server keeps a synchronous copy here and syncs it in the background.
 */
import type { DrawingController } from './controller.js';
import type { DrawingsDocument } from './types.js';
/** An instrument as a chart's data context names it. */
export interface DrawingInstrument {
    symbol?: string;
    exchange?: string;
}
/**
 * Where the documents live, one per instrument key. The host's choice:
 * `memoryDrawingStore` (the default), `webStorageDrawingStore` over a web
 * storage the host hands it, or its own. Synchronous; a throw from any
 * method, or `set` returning false, is a failure the helper reports.
 */
export interface DrawingDocumentStore {
    /** The document stored under `key`, or null (or undefined) when there is none. */
    get(key: string): unknown;
    /** Store `document` under `key`. False, or a throw, when the write did not land. */
    set(key: string, document: DrawingsDocument): boolean | void;
    /** Forget whatever is stored under `key`. */
    remove(key: string): void;
}
/** The three members of a web storage `webStorageDrawingStore` uses. */
export interface DrawingTextStorage {
    getItem(key: string): string | null;
    setItem(key: string, value: string): void;
    removeItem(key: string): void;
}
/** The slice of the chart `InstrumentDrawings` needs. */
export interface InstrumentDrawingsChart {
    readonly isDestroyed?: boolean;
    on(event: string, handler: (payload: unknown) => void): () => void;
    getDataContext?(): Readonly<DrawingInstrument> | undefined;
    /**
     * Optional, the first two together: the panes, the studies on them and
     * the slot of the price pane. With them each document is saved with the
     * panes its drawings are on, and read back onto those panes where they
     * stand now; without them a drawing keeps its slot.
     */
    panes?(): readonly unknown[];
    /** `indicatorId`, the kind of study, lets a pane rebuilt with new ids (a template applied again) keep its drawings. */
    indicators?(): readonly {
        readonly id: string;
        readonly paneIndex: number;
        readonly indicatorId?: string;
    }[];
    primaryPaneIndex?(): number;
}
/** A store operation that failed, as `InstrumentDrawingsOptions.onError` receives it. */
export interface InstrumentDrawingsError {
    operation: 'read' | 'write' | 'remove';
    key: string;
    error: unknown;
}
export interface InstrumentDrawingsOptions {
    /** Where the documents live. Default: `memoryDrawingStore()`, for the life of the page. */
    store?: DrawingDocumentStore;
    /**
     * The key an instrument's document is stored under, or null for a context
     * that names no instrument. Default `instrumentDrawingsKey`. A host that
     * wants drawings per data variant too, or one namespace per chart, says so here.
     */
    key?: (instrument: DrawingInstrument) => string | null;
    /**
     * Which document wins when the helper starts on an instrument the store
     * already holds one for while the controller holds another. `'stored'`
     * (default) loads the stored one, which is right for a chart built fresh.
     * `'live'` keeps the controller's, even an empty one, and writes it to the
     * store, for a host that has just loaded that instrument's drawings itself
     * (a layout, a chart rebuilt from the one it replaces). Either way, drawings the
     * controller holds for an instrument the store has nothing for are kept as
     * that instrument's: that is how a document saved before drawings were per
     * instrument is attached to the instrument it was drawn on.
     */
    prefer?: 'stored' | 'live';
    /** Called for every store operation that failed. The document stays in memory for the session. */
    onError?: (error: InstrumentDrawingsError) => void;
}
/**
 * The default key: the exchange and the symbol, `NSE:INFY`, or the symbol
 * alone when there is no exchange. Each part is URI-encoded, so a colon
 * inside a symbol cannot make two instruments one key. Null when the symbol
 * is missing or blank. Case is kept: the host decides whether `infy` and
 * `INFY` are one instrument, and the widget uppercases symbols itself.
 */
export declare function instrumentDrawingsKey(instrument: DrawingInstrument | null | undefined): string | null;
/** A store in memory, for the life of the page. Each document is kept as text, so no caller shares an object with it. */
export declare function memoryDrawingStore(): DrawingDocumentStore;
/**
 * A store over a web storage the host hands it (the page's `localStorage`,
 * or anything with the same three members), one JSON entry per instrument
 * under `prefix`. A text that does not parse throws from `get`, which the
 * helper reports and treats as no drawings.
 */
export declare function webStorageDrawingStore(storage: DrawingTextStorage, prefix: string): DrawingDocumentStore;
/**
 * Attach a document saved before drawings were kept per instrument (one set
 * for the whole chart) to the instrument it was saved with, so no one loses
 * the drawings they already have. It is written only when the store holds
 * nothing for that instrument yet and the document has something in it; an
 * instrument that already has its own keeps it. True when it was written.
 */
export declare function migrateUnscopedDrawings(store: DrawingDocumentStore, key: string | null, document: unknown): boolean;
/**
 * Keeps a drawing controller's document per instrument. Build it once the
 * controller exists; it follows the chart's data context from then on.
 *
 * ```ts
 * const scoped = new InstrumentDrawings(chart, draw, {
 *   store: webStorageDrawingStore(localStorage, 'my-app:drawings:'),
 * });
 * chart.setDataContext({ symbol: 'INFY', exchange: 'NSE', interval: '5m' });
 * ```
 */
export declare class InstrumentDrawings {
    private readonly _chart;
    private readonly _draw;
    private readonly _store;
    private readonly _keyOf;
    private readonly _onError;
    private _key;
    /**
     * The current instrument's document as this chart last read or wrote it:
     * a write that changes nothing is skipped, and what another writer stored
     * since is told apart from this chart's own changes against it.
     */
    private _text;
    /**
     * The panes the drawings on the chart were read with, while the chart may
     * not have them yet: a document read as a widget starts, before its layout
     * lands. `text` is the document as read, `stamp` its panes as stored, and
     * `panes` those after every pane moved or removed since. Null once the
     * drawings are on the panes standing now.
     */
    private _pending;
    /** Documents whose write failed, by key: what the store should hold, kept for the session. */
    private readonly _held;
    private _swapping;
    private _destroyed;
    private readonly _off;
    constructor(chart: InstrumentDrawingsChart, controller: DrawingController, options?: InstrumentDrawingsOptions);
    get isDestroyed(): boolean;
    /** The key of the instrument whose drawings are on the chart, or null before the chart has named one. */
    key(): string | null;
    /**
     * Move to another instrument now, without waiting for the chart's data
     * context: for a host that does not publish one, or that switches its
     * drawings ahead of its data. A later context naming the same instrument
     * changes nothing. Null, or an instrument with no key, changes nothing.
     */
    setInstrument(instrument: DrawingInstrument | null): void;
    /**
     * The saved document of an instrument: the drawings on the chart for the
     * current one, the stored document for any other, on the panes standing
     * now, or null when it has none (or no key). A copy either way. The
     * current one's names the panes it is drawn on (`panes`), as it is stored,
     * so a layout restored with it puts each drawing on its study's pane.
     */
    document(instrument: DrawingInstrument): DrawingsDocument | null;
    /**
     * Replace one instrument's drawings, drawn on the panes standing now, or
     * on those it names (`panes`, as stored). On the current instrument that
     * is the controller's `fromJSON`, which clears its undo history; on any
     * other, the stored document, shown when the chart next moves there. For a
     * layout that brings the drawings of an instrument the chart is about to show.
     */
    setDocument(instrument: DrawingInstrument, document: unknown): void;
    /**
     * The document to store when another writer may have stored one since
     * `base`, the stored document `ours` was made from: each drawing `ours`
     * added, changed or deleted since `base` as `ours` has it, every other as
     * `theirs` (what the store holds now) has it, on the panes `ours` names.
     * For a store whose writes land later than they are made, so that two
     * writes made before either landed keep both: the widget's own store
     * merges each write as it lands. Since 2.7.3.
     */
    static merge(base: unknown, ours: unknown, theirs: unknown): DrawingsDocument;
    /** Write the current instrument's document now, and any the store refused before. False while one is still refused. */
    save(): boolean;
    /** Stop following the chart. The documents stay where they are. */
    destroy(): void;
    private _keyFor;
    /** The drawings the controller would save, as text. */
    private _live;
    /**
     * The panes standing now: null for the price pane, its studies by id and
     * kind for any other. Null for a chart that does not report them.
     */
    private _panes;
    /**
     * `document` as it is stored: with the panes it is drawn on, when they are
     * known and there is more than the price pane. A document stored without
     * them keeps its slots when read, which on one pane is all there is.
     */
    private _stamped;
    /** Take `key` as the current instrument, with the drawings `prefer` picks. */
    private _start;
    private _follow;
    private _swap;
    /** Put `document` on the controller without the change it announces being written back. */
    private _load;
    private _changed;
    /**
     * The whole document was replaced. When it is the one read (a layout
     * restored over it), it is still on the panes it was read with; anything
     * else is drawn on the panes standing now.
     */
    private _restored;
    /**
     * A layout restored with drawings that name their panes (`document`'s, as
     * the widget restores a state over the drawings on the chart): they are
     * on those panes, and go onto the panes their studies hold once the layout
     * has landed (`_settle`), wherever it puts them.
     */
    private _restoredOnPanes;
    /** A layout has landed: drawings read before it go onto its panes. */
    private _settle;
    /** Write the current document when it changed, or always when `force`. */
    private _saveCurrent;
    /**
     * What the current instrument's entry is to hold: the drawings on the
     * chart, with whatever another writer stored since this chart last read or
     * wrote it (see the module notes), and the panes they are drawn on. A store
     * that cannot say what it holds, or that refused this chart's last write
     * and so does not hold what it was read against, is written as this chart
     * has it.
     */
    private _outgoing;
    /** Store `document` under `key`; true when it landed. */
    private _write;
    /** What the store holds for `key`, a held write first, or null. */
    private _raw;
    /**
     * The stored document for `key` (or the stored `value` given), migrated to
     * the current shape and put on the panes `onto` when given, or null.
     */
    private _read;
    private _report;
}
/** `new InstrumentDrawings(chart, controller, options)`, as a function. */
export declare function createInstrumentDrawings(chart: InstrumentDrawingsChart, controller: DrawingController, options?: InstrumentDrawingsOptions): InstrumentDrawings;
