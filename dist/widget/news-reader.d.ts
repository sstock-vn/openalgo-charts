/**
 * An instrument's news, without DOM: the newest page, older pages by the
 * provider's cursor, and one lifecycle per instrument. Switching instrument or
 * destroying aborts what is in flight, and an answer that arrives anyway is
 * dropped by generation, because a provider may ignore the signal. Text is
 * kept as plain text; deciding which links are safe to open is the view's.
 */
import type { InstrumentKey, NewsFeed, NewsItem } from '../index.js';
export type NewsStatus = 'idle' | 'loading' | 'ready' | 'empty' | 'error';
export interface NewsSnapshot {
    instrument: InstrumentKey | null;
    /** `loading` covers a refresh too; the items already shown stay in `items`. */
    status: NewsStatus;
    /** Newest first, one per provider ID. */
    items: readonly NewsItem[];
    /** The provider offered an older page. */
    hasMore: boolean;
    loadingMore: boolean;
    /** The items shown could not be refreshed, or have outlived the stale window. */
    stale: boolean;
    /** The newest page failed to reload and the items shown are the earlier answer. */
    refreshFailed: boolean;
    /** The latest failure, cleared by the next success. */
    error: string | null;
    /** Local clock in milliseconds of the last newest-page answer. */
    loadedAt: number | null;
}
export interface NewsReaderOptions {
    feed: NewsFeed;
    /** Items asked for per page. Default 20. */
    pageSize?: number | undefined;
    /** News older than this since its load is flagged stale. Default 300000 ms. */
    staleAfterMs?: number | undefined;
    /** Items held at most; paging stops there. Default 500. */
    maxItems?: number | undefined;
    now?: () => number;
    onChange?(snapshot: NewsSnapshot): void;
}
export declare class NewsReader {
    private readonly _feed;
    private readonly _pageSize;
    private readonly _staleAfter;
    private readonly _maxItems;
    private readonly _now;
    private readonly _onChange;
    private _instrument;
    private _status;
    private _items;
    private _cursor;
    private _loadingMore;
    private _refreshFailed;
    private _error;
    private _loadedAt;
    private _generation;
    private readonly _controllers;
    private _staleTimer;
    private _destroyed;
    constructor(options: NewsReaderOptions);
    /** Follow another instrument. The same identity is a no-op; null clears the list. */
    setInstrument(instrument: InstrumentKey | null): void;
    /** Reload the newest page. The items shown stay until it answers. */
    refresh(): Promise<void>;
    /** Append the next older page, if the provider offered one and none is loading. */
    loadMore(): Promise<void>;
    snapshot(): NewsSnapshot;
    destroy(): void;
    /** One page for the current instrument; undefined when superseded, an Error when it failed. */
    private _request;
    /** Merge a page, newest first, one per ID. Returns how many were new, or 0 once the cap stops paging. */
    private _take;
    /** The next cursor, or null when there is none or it would ask for the same page again. */
    private _nextCursor;
    private _cancel;
    private _scheduleStale;
    private _emit;
}
