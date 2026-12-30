/**
 * Quote state for a list of instruments, without DOM.
 *
 * The board holds one stream per visible instrument and nothing for the rest,
 * so a watchlist of hundreds costs only what is on screen. It reports every
 * quote with a status that says how far to trust it: a quote held while its
 * stream reconnects, or one that outlived its row's visibility, is stale until
 * a fresh answer replaces it. It never derives a quote from bars.
 */
import type { InstrumentKey, QuoteFeed, QuoteSnapshot } from '../index.js';
/** How far a row's quote can be trusted right now. */
export type QuoteRowStatus = 'loading' | 'live' | 'delayed' | 'snapshot' | 'stale' | 'unavailable' | 'error';
/** The whole board: the source kind and the worst stream state among visible rows. */
export type QuoteBoardStatus = 'unavailable' | 'idle' | 'snapshot' | 'connecting' | 'live' | 'reconnecting' | 'disconnected' | 'error';
export interface QuoteRow {
    instrument: InstrumentKey;
    quote: QuoteSnapshot | null;
    status: QuoteRowStatus;
    /** Local clock in milliseconds when the quote shown arrived. */
    receivedAt: number | null;
}
export interface QuoteBoardOptions {
    /** Without one, every row is `unavailable`. */
    feed?: QuoteFeed | null | undefined;
    /** A snapshot older than this is stale. Default 60000 ms. */
    staleAfterMs?: number | undefined;
    /** Refresh interval for visible rows when the source cannot stream. 0 disables. Default 15000 ms. */
    pollMs?: number | undefined;
    now?: () => number;
    /** Called after any change a row or the status shows. */
    onChange?(): void;
}
/** Change and percent change against the provider's reference close, or null when it gave none. */
export declare function quoteChange(quote: QuoteSnapshot): {
    change: number;
    percent: number;
} | null;
export declare class QuoteBoard {
    private readonly _feed;
    private readonly _staleAfter;
    private readonly _pollMs;
    private readonly _now;
    private readonly _onChange;
    private readonly _entries;
    private _visible;
    private readonly _requests;
    private _seq;
    private _error;
    private _poll;
    private _stale;
    private _resync;
    private _destroyed;
    constructor(options: QuoteBoardOptions);
    /** The instruments on screen. Streams and snapshot requests follow this set exactly. */
    setVisible(instruments: readonly InstrumentKey[]): void;
    row(instrument: InstrumentKey): QuoteRow;
    status(): QuoteBoardStatus;
    /** The last snapshot failure, cleared by the next success. */
    error(): string | null;
    /** Instruments with an open stream, in screen order. */
    subscribed(): InstrumentKey[];
    destroy(): void;
    private _show;
    private _hide;
    private _trim;
    private _accept;
    private _queueResync;
    private _snapshot;
    private _schedulePoll;
    /** When a visible row turns stale by age alone, or null when age cannot change what it shows. */
    private _expires;
    /**
     * One timer, for the next moment a row on screen ages into stale. A deadline
     * already passed is a row already shown stale, so an idle board waits for
     * nothing and repaints nothing.
     */
    private _scheduleStale;
}
