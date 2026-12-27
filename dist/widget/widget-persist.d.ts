import { InstrumentDrawings } from '../draw/index.js';
import { WidgetBus, WidgetStorage, type AsyncStorageLike, type StorageLike, type WidgetBusEvents } from './context.js';
import type { WidgetChartState, WidgetImpl, WidgetRestoreReport, WidgetState } from './widget.js';
/** What a widget opens with when nothing was saved, without outranking what was. */
export interface WidgetStartOptions {
    /**
     * The interval a first visit opens with. A saved interval wins over it,
     * and `interval` wins over both. Default `1d`.
     */
    defaultInterval?: string | undefined;
}
/** The slice of the shell the persistence reads and drives. */
export interface PersistHost {
    readonly chart: WidgetImpl['chart'];
    readonly draw: WidgetImpl['draw'];
    readonly instrumentDrawings: WidgetImpl['instrumentDrawings'];
    readonly context: WidgetImpl['context'];
    readonly _doc: WidgetImpl['_doc'];
    readonly _opts: WidgetImpl['_opts'];
    readonly _bus: WidgetImpl['_bus'];
    readonly _storage: WidgetImpl['_storage'];
    readonly _timeframePreferences: WidgetImpl['_timeframePreferences'];
    readonly _toasts: WidgetImpl['_toasts'];
    readonly _series: WidgetImpl['_series'];
    readonly _rail: WidgetImpl['_rail'];
    readonly _topbar: WidgetImpl['_topbar'];
    readonly _statusline: WidgetImpl['_statusline'];
    readonly _mobile: WidgetImpl['_mobile'];
    readonly _dock: WidgetImpl['_dock'];
    readonly _destroyed: WidgetImpl['_destroyed'];
    readonly _cleanups: WidgetImpl['_cleanups'];
    _symbol: WidgetImpl['_symbol'];
    _exchange: WidgetImpl['_exchange'];
    _interval: WidgetImpl['_interval'];
    _variant: WidgetImpl['_variant'];
    _keepView: WidgetImpl['_keepView'];
    _pendingView: WidgetImpl['_pendingView'];
    _saveTimer: WidgetImpl['_saveTimer'];
    readonly getState: WidgetImpl['getState'];
    readonly chartType: WidgetImpl['chartType'];
    readonly setTheme: WidgetImpl['setTheme'];
    readonly setChartType: WidgetImpl['setChartType'];
    readonly _selectChartType: WidgetImpl['_selectChartType'];
    readonly reload: WidgetImpl['reload'];
    readonly _cancelNavigation: WidgetImpl['_cancelNavigation'];
    readonly _publishDataContext: WidgetImpl['_publishDataContext'];
    readonly _scheduleSave: WidgetImpl['_scheduleSave'];
    readonly _saveNow: WidgetImpl['_saveNow'];
    readonly root: WidgetImpl['root'];
    readonly history: WidgetImpl['history'];
    readonly dataController: WidgetImpl['dataController'];
    readonly _themeName: WidgetImpl['_themeName'];
    _restoring: WidgetImpl['_restoring'];
    _holdDrawings: WidgetImpl['_holdDrawings'];
    _saveWanted: WidgetImpl['_saveWanted'];
    _stateGiven: WidgetImpl['_stateGiven'];
    _keepSaved: WidgetImpl['_keepSaved'];
    _layoutText: WidgetImpl['_layoutText'];
}
/**
 * The body of the public `stripView`, which widget.ts declares, documents
 * and delegates here, so a saved layout can be read without importing
 * widget.ts at run time.
 */
export declare function stripView(state: WidgetChartState): WidgetChartState;
/**
 * Why a chart state cannot be restored in full on this page: the first study
 * it names that is not registered, or '' when there is none. The engine
 * would drop such a study and restore the rest, so a layout is refused
 * instead, before anything changes. Internal, shared with layouts-target.ts.
 */
export declare function unavailableStudy(chart: {
    readonly indicators?: unknown;
}): string;
/**
 * The saved layout, onto the dataset it belongs to: its view only on the
 * instrument (symbol and exchange), interval and variant it was saved on,
 * then its rail preferences and panels. Runs once the chrome is built.
 *
 * A layout this page cannot restore in full (a study it has not registered,
 * an input it refuses) is refused whole and stays stored: no save this
 * session writes over it, so a page that can restore it still finds it.
 */
export declare function applySavedLayout(this: PersistHost, saved: WidgetState | null): void;
/**
 * Drawings per instrument, from the store the host named or the one the
 * persisted layout sits in. A layout saved before drawings were per
 * instrument holds the drawings of the instrument it was saved on, which
 * are attached to that instrument here, so opening on another symbol
 * neither shows them there nor loses them.
 */
export declare function scopeDrawings(this: PersistHost, saved: WidgetState | null): InstrumentDrawings;
/**
 * The widget's storage over `store`, reporting its failures on the status
 * line. Over an asynchronous store each instrument's drawings are merged into
 * what another tab or widget stored as they land, rather than written over
 * it; over a synchronous one the drawings read the store just before each
 * write, which merges them there already.
 */
export declare function openStorage(this: PersistHost, namespace: string, store: StorageLike | AsyncStorageLike | null): WidgetStorage;
/** What `restoreState` applies, inside the history's `ignore`. */
export declare function restoreWidgetState(this: PersistHost, state: unknown): WidgetRestoreReport;
/** The stored layout, checked field by field, or null when nothing this build can read is stored. */
export declare function readSaved(this: PersistHost): WidgetState | null;
/** One write, a debounce after the last change, because drags fire per frame. */
export declare function scheduleSave(this: PersistHost): void;
/** The write itself, now: a failure is reported on the status line, never thrown. Nothing while a refused layout is kept. */
export declare function saveNow(this: PersistHost): void;
/**
 * Whether to write as the page or the shell goes: for a save still pending,
 * or for the view, which a scroll does not save on its own. Not for the view,
 * though, when another tab on the namespace has stored a layout since this
 * one last read or wrote it: this one's older layout would overwrite it.
 */
export declare function savesOnLeave(this: PersistHost): boolean;
/** Writes a pending save when the page goes away; the listener goes with the shell. */
export declare function flushOnPageHide(this: PersistHost): void;
/**
 * With an asynchronous store: keep the shell out of sight, read the store,
 * then apply what it holds and start the load that was held. The promise is
 * the widget's `ready`, and never rejects.
 */
export declare function restoreWhenLoaded(this: PersistHost): Promise<void>;
/**
 * The shell's own bus, which can hold back its listeners' throws while a late
 * restore runs. A host's listener that throws is its own bug, and must not
 * leave that restore half applied or its held load never started: the next
 * save would write the half over the whole layout. The setters let such a
 * throw reach the host's own call; a late restore has no call above it, and
 * `ready` never rejects, so there it is dropped, as the engine drops one from
 * its own events, after every other listener has run. An error of the
 * restore's own still reaches its report.
 */
export declare class ShellBus extends WidgetBus<WidgetBusEvents> {
    private _sheltered;
    emit<K extends keyof WidgetBusEvents & string>(event: K, payload: WidgetBusEvents[K]): void;
    /** Run `body` with its listeners' throws held back. */
    shelter(body: () => void): void;
}
