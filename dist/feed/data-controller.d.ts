import type { Bar } from '../model/bar.js';
import type { BarsRequest, DataFeed, LiveBarMeta, UnsubscribeFn } from './types.js';
import { type HistoryRequestPool } from './request-pool.js';
import { type DataVariantDimension } from './data-variant.js';
/** `unsupported`: the provider does not declare the requested variant, so nothing was fetched. */
export type DataLoadingStatus = 'idle' | 'loading' | 'ready' | 'empty' | 'refreshing' | 'stale' | 'error' | 'unsupported';
export type HistoryLoadingStatus = 'idle' | 'loading' | 'error' | 'exhausted' | 'limited';
export type DataUpdateReason = 'load' | 'cache' | 'live' | 'refresh' | 'prepend' | 'resume' | 'state';
/** Display bars are held still while paused; bars() retains the live store. */
export interface DataLoadingSnapshot {
    readonly request: Readonly<BarsRequest> | null;
    readonly bars: readonly Bar[];
    readonly status: DataLoadingStatus;
    readonly historyStatus: HistoryLoadingStatus;
    readonly hasMore: boolean | null;
    readonly error?: Error;
    readonly historyError?: Error;
    readonly reason: DataUpdateReason;
    readonly paused: boolean;
    /** With status `unsupported`: the first field of the request's variant the provider does not serve. */
    readonly unsupported?: DataVariantDimension;
}
export interface DataLoadingOptions {
    requestPool?: HistoryRequestPool;
    timeoutMs?: number;
    pageSize?: number;
    /** Date-window fallback for feeds without getBarsPage. Defaults to the load window. */
    pageWindowSec?: number;
    /** Empty windows inspected per gesture, without claiming permanent exhaustion. */
    maxEmptyPages?: number;
    maxBars?: number;
    /**
     * Bars a first load should hold before it reports ready. When the first
     * window comes back shorter (a sparse or young listing, a narrow window),
     * older pages are fetched the way `loadMore` fetches them, until this many
     * bars, the provider has no more, `maxBars`, or `maxEmptyPages` empty pages
     * in a row; then one `'load'` snapshot goes out. A failed page keeps what
     * the first window held. Unset loads one window, as before.
     */
    minLoadBars?: number;
    /** Optional history repair cadence. Zero disables polling. */
    pollIntervalMs?: number;
    /**
     * Repair the tail when a bar closes, driven by the stream rather than the
     * clock. A pushed bar that opens a new bucket means the bar before it has
     * just closed, so one refresh runs `delayMs` later (default 2500 ms), long
     * enough for a broker's history to have published the close. Nothing fires
     * while the stream is quiet, so a closed market costs no requests. When the
     * reply still stops short of the bar that closed, the repair retries
     * `retries` times (default 2), `retryDelayMs` apart (default 5000 ms).
     * Off by default.
     */
    refreshOnBarClose?: boolean | {
        delayMs?: number;
        retries?: number;
        retryDelayMs?: number;
    };
    /**
     * Refresh at once when a pushed bar skips one or more whole buckets, which
     * is what a stream leaves behind after a dropped socket, a hidden tab or a
     * sleeping machine. Needs a fixed-length interval. Off by default.
     */
    refreshOnGap?: boolean;
    /**
     * How many bars back from the tail a refresh re-fetches. Unset re-fetches
     * the whole load window on every refresh, which is what polling always did;
     * a small number turns each repair into a tail request. A gap repair widens
     * the window to cover the gap. Needs a fixed-length interval; any other
     * interval keeps the whole window.
     */
    refreshWindowBars?: number;
    /**
     * What to do with a bar that breaks the OHLC rules (a high under the body,
     * a low over it, a non-finite price, a negative volume). `'reject'` fails
     * the whole batch, as before. `'repair'` widens high and low to cover the
     * body, drops the volume when it is negative, and drops only a bar whose
     * time or prices are not finite. `'drop'` removes every bar that breaks a
     * rule. A live bar that would be dropped is ignored rather than failing the
     * chart. Defaults to `'reject'`.
     */
    invalidBars?: InvalidBarsMode;
    /** Called once per batch that repaired or dropped bars, with the counts. */
    onInvalidBars?: (report: InvalidBarsReport) => void;
    /** UTC seconds. */
    now?: () => number;
}
export type InvalidBarsMode = 'reject' | 'repair' | 'drop';
export interface InvalidBarsReport {
    readonly request: Readonly<BarsRequest> | null;
    readonly repaired: number;
    readonly dropped: number;
}
/**
 * Owns history, paging and live updates for one current instrument. Consumers
 * decide how to paint snapshots; no canvas, DOM or broker execution is owned here.
 */
export declare class DataLoadingController {
    private readonly _feed;
    private readonly _pool;
    private readonly _options;
    private readonly _listeners;
    private _state;
    private _bars;
    private _scope;
    private _refreshAbort;
    private _pageAbort;
    private _loadWork;
    private _pageWork;
    private _unsubscribe;
    private _stream;
    private _generation;
    private _refreshId;
    private _before;
    private _buffer;
    private _poll;
    private _visible;
    private _destroyed;
    /**
     * Whether the provider has said it serves the current request's variant, or
     * the request names none. Until it has, nothing fetches, refreshes or pages
     * that variant: a declaration that failed is not a declaration.
     */
    private _declared;
    /** Seconds per bar of the current request, null when the interval is not fixed-length. */
    private _seconds;
    /** Bucket whose open is only the first tick a builder saw, until history covers it. */
    private _provisionalTime;
    /** Bucket the stream last delivered, whose close is newer than a history snapshot of it. */
    private _liveTime;
    /**
     * The last refresh failed, so what the stream delivered since is newer than
     * any history this controller holds. Through 2.7.2 those ticks waited in the
     * buffer and a retry kept them; the buffer is shown now, and this keeps the retry's answer.
     */
    private _ahead;
    private _repairTimer;
    private _repairRetries;
    private _pendingRepair;
    private readonly _barClose;
    constructor(feed: DataFeed, options?: DataLoadingOptions);
    getState(): DataLoadingSnapshot;
    bars(): readonly Bar[];
    subscribe(listener: (snapshot: DataLoadingSnapshot) => void): UnsubscribeFn;
    load(req: BarsRequest): Promise<readonly Bar[]>;
    private _load;
    /**
     * Refresh the window from history. A refresh asked for here is
     * authoritative for the forming bar's close too: a host asks after its
     * stream reconnected or its page came back, when the stream's last close is
     * the stale one. The controller's own poll and bar-close repair run while
     * the stream is live, so they keep the close the stream delivered, and so
     * does a retry after a failed refresh.
     */
    refresh(): Promise<readonly Bar[]>;
    private _refresh;
    /**
     * Show what the stream delivered while a refresh held the display, one bar
     * at a time and in order, before the refresh's answer replaces it. A reader
     * of the display (an alert, a study) then meets each as the live update it
     * was. Folded into the replacement it reads as history: an alert armed
     * since the last update seeds on it, and a touch that came back inside the
     * bar is gone. Returns false when a listener moved the controller on.
     */
    private _showBuffered;
    /** The span a refresh asks history for: the request's own width ending now, or a tail window. */
    private _refreshWindow;
    /**
     * Put a refresh's answer in place of the window it covers, keep what the
     * stream built past it, and fold in what arrived meanwhile. Returns the
     * newest bar time the answer held.
     */
    private _mergeRefresh;
    /**
     * Supply bars from an existing host subscription instead of subscribing twice.
     *
     * `meta.provisional` marks a bar whose open is only the first tick a builder
     * saw, see `CandleUpdate.provisional`. Pushed onto a bar history already
     * holds for that bucket, it keeps that bar's open and widens the extremes
     * instead of replacing them, so a repair that found the true open is not
     * undone by the next tick.
     */
    pushBar(value: Bar, meta?: LiveBarMeta): void;
    /** The stream opened a bucket: the one before it closed, and any between were skipped. */
    private _onNewBucket;
    private _scheduleRepair;
    /** Run a repair now, or queue one behind the refresh already in flight rather than aborting it. */
    private _requestRepair;
    private _clearRepairTimer;
    /**
     * One older page. `until` (UTC seconds) widens a date feed's window to reach
     * it in one request, up to `maxBars` bars of a fixed interval; a paged feed
     * keeps its ordinary window.
     */
    loadMore(until?: number): Promise<readonly Bar[]>;
    private _loadMore;
    setPaused(paused: boolean): void;
    setVisible(visible: boolean): void;
    destroy(): void;
    /**
     * Page older history into a first load until it holds `minLoadBars`, before
     * anything is published, so the first snapshot already fills the view the
     * host asked for. Returns the history fields that snapshot should carry.
     */
    private _fill;
    private _pageWindow;
    /** Ask the feed for the bars in the `window` seconds before `before`. */
    private _fetchOlder;
    /** The bars a page adds, with the cursor moved past it; null when the page leaves the cursor where it was. */
    private _takePage;
    private _current;
    /** Every batch passes the OHLC rules here, in the mode the host chose, and reports what it changed. */
    private _normalize;
    private _merge;
    private _replaceWindow;
    private _limit;
    private _publish;
    private _startStream;
    private _release;
    private _clearPoll;
    private _schedulePoll;
    private _cancel;
}
