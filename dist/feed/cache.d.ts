/**
 * Warm-load bar cache: a wrapper around ANY `DataFeed`, so a custom feed gets
 * the same behaviour as `OpenAlgoDataFeed`.
 *
 *     const feed = withBarCache(new OpenAlgoDataFeed(cfg), { ttlMs: 60_000 });
 *
 * The design decisions, all of which are load-bearing:
 *
 * **Key.** `symbol | exchange | interval`, then the data variant when the
 * request names one (extended hours, raw prices): each is a separate provider
 * series, and the default variant adds nothing, so keys written before
 * variants existed still match. The requested range is deliberately
 * NOT part of the key: one entry per series holds the widest set fetched so
 * far, and a narrower request is served by slicing it. Keying on the range
 * would miss on every pan and on every "same chart, one bar later" reload,
 * which is exactly the traffic warm-load is meant to remove.
 *
 * **Freshness.** Two independent gates, both of which must pass:
 *   1. `ttlMs` bounds absolute age.
 *   2. Nothing new can have closed. An entry is complete through `to`; the next
 *      bar closes at `to + 1 + intervalSec`, measured on the feed's own bar
 *      grid rather than on UTC midnight, so a daily Indian bar opening at 03:45
 *      UTC is judged against its own session, not against the wrong boundary.
 * The effect is what you want from a warm cache: a closed session stays usable
 * for the whole TTL, while a 1m chart is only reused inside the current minute.
 *
 * **The forming bar is never cached.** A bar whose close time is still in the
 * future keeps moving, and serving yesterday's snapshot of it to a live chart
 * is worse than not caching at all: the chart would paint a frozen candle and
 * have no way to know. So the trailing forming bar is dropped on store, and
 * coverage ends at the last CLOSED bar. A cache hit can therefore be short by
 * at most one bar, the one a live subscription re-supplies immediately, and is
 * never wrong about a bar it does return.
 *
 * **Bounds.** Capped on both entry count (`max`) and total cached bars
 * (`maxBars`), LRU-evicted. Entries alone do not bound memory (one intraday
 * series can be 100k bars); bar count is the honest proxy for bytes that can be
 * measured without serialising. Byte counting would mean stringifying every
 * entry on every write, which costs more than the cache saves.
 *
 * **Storage.** A bounded in-memory copy is always available. A host may inject
 * `storage` to persist through localStorage, IndexedDB, or another store, but
 * the engine will not choose one itself. Durable reads, writes, and deletes are
 * best effort so storage denial or quota exhaustion cannot block market data.
 * Store methods may return a promise. `CachedBars` is plain JSON so it
 * round-trips through `JSON.stringify` unchanged.
 *
 * **Opt-out.** `getBars({ ..., noCache: true })` always hits the network (and
 * refreshes the entry); `invalidate()` and `clear()` drop entries by hand.
 */
import type { Bar, UTCSeconds } from '../model/bar.js';
import type { BarsPage, BarsPageRequest, BarsRequest, DataFeed, MarketDepth, UnsubscribeFn, LiveBarMeta, SymbolMatch, SymbolSearchRequest } from './types.js';
import { type DataVariantCapabilities, type DataVariantQuery } from './data-variant.js';
export type MaybePromise<T> = T | Promise<T>;
/** One cached series. Plain JSON: safe to persist as-is. */
export interface CachedBars {
    /** Persisted schema version. Missing means the compatible legacy schema. */
    version?: number;
    /** Closed bars only, ascending by time. */
    bars: Bar[];
    /** Coverage start: the `from` of the request that filled this entry. */
    from: UTCSeconds;
    /** Coverage end (inclusive): the last instant this entry is complete to. */
    to: UTCSeconds;
    /** Wall clock (ms) at store time, for TTL. */
    storedAt: number;
    /**
     * When the bar AFTER this entry's coverage closes, so freshness needs no
     * re-resolve. Null is impossible here: an entry whose bars have no knowable
     * close is never stored in the first place.
     */
    nextClose: UTCSeconds;
}
/**
 * Pluggable durable store. Sync or async operations are awaited and isolated
 * from the network result. The cache always keeps its own bounded memory copy.
 */
export interface BarCacheStore {
    get(key: string): MaybePromise<CachedBars | undefined>;
    set(key: string, value: CachedBars): MaybePromise<void>;
    delete(key: string): MaybePromise<void>;
}
export interface BarCacheOptions {
    /** Absolute age bound, ms. Default 5 minutes. */
    ttlMs?: number;
    /** Maximum entries before LRU eviction. Default 24. */
    max?: number;
    /** Maximum total cached bars before LRU eviction. Default 250_000. */
    maxBars?: number;
    /** Optional durable store. Bounded in-memory retention is always enabled. */
    storage?: BarCacheStore;
    /** Injectable clock (ms), for tests and for hosts with a server clock. */
    now?: () => number;
    /**
     * Override how the cache decides when a bar closes. Return null for "unknown",
     * which makes the cache refuse to store the series rather than guess. Defaults
     * to {@link barCloseSec}, which asks the interval registry.
     */
    barCloses?: (interval: string, barStartSec: UTCSeconds) => number | null;
    /** IANA zone for calendar intervals. Defaults to the engine default. */
    timezone?: string;
}
/** A `BarsRequest` that can force a fresh fetch. */
export interface CachedBarsRequest extends BarsRequest {
    /** Skip the cached entry, fetch, and replace it with the fresh result. */
    noCache?: boolean;
}
/** Counts what this instance is tracking, not what a persistent store holds. */
export interface BarCacheStats {
    entries: number;
    bars: number;
    hits: number;
    misses: number;
    evictions: number;
}
/** Current persisted entry schema. Legacy entries without this field remain readable. */
export declare const BAR_CACHE_VERSION = 1;
/**
 * The instant a bar starting at `barStartSec` closes, or null when that cannot
 * be known from the interval alone.
 *
 * This asks the interval registry rather than parsing the token itself. A second
 * parser here was the bug: it matched a fixed set of letter codes and returned
 * 60 seconds for anything else, so a host that registered its own code got a
 * cache that believed a new bar closed every minute. A tick-count series keyed
 * that way is served stale for up to a minute at a time, and a registered
 * calendar code was approximated at 30 days.
 *
 * Null means "no fixed close", and it is returned for two genuinely different
 * situations that both demand the same conservative answer:
 *
 *  - **tick and volume bars**, which close on trade flow. A 500-tick bar may run
 *    for a second or an hour, so nothing about elapsed time says whether the
 *    last bar is complete.
 *  - **an unregistered code.** Guessing 60 seconds is how the old parser turned
 *    a typo into a silently wrong cache.
 *
 * The caller must treat null as "cannot cache and cannot serve past coverage",
 * which is the safe direction: it refetches rather than serving something stale.
 */
export declare function barCloseSec(interval: string, barStartSec: UTCSeconds, zone?: string): number | null;
export declare function barCacheKey(req: BarsRequest): string;
export declare class BarCache implements DataFeed {
    /** The wrapped feed, for callers that need something this wrapper does not forward. */
    readonly source: DataFeed;
    private readonly _backing;
    private readonly _memory;
    /** Keys whose durable value may still exist after a failed write or delete. */
    private readonly _tombstones;
    private readonly _writes;
    private readonly _ttlMs;
    private readonly _max;
    private readonly _maxBars;
    private readonly _now;
    private readonly _barCloses;
    private readonly _index;
    private _tick;
    private _hits;
    private _misses;
    private _evictions;
    constructor(feed: DataFeed, options?: BarCacheOptions);
    subscribeBars?: (req: BarsRequest, onBar: (bar: Bar, meta?: LiveBarMeta) => void, ...rest: unknown[]) => UnsubscribeFn;
    subscribeDepth?: (req: BarsRequest, onDepth: (depth: MarketDepth) => void, ...rest: unknown[]) => UnsubscribeFn;
    getBarsPage?: (req: BarsPageRequest) => Promise<BarsPage>;
    dataVariants?: (query: DataVariantQuery) => DataVariantCapabilities | Promise<DataVariantCapabilities>;
    searchSymbols?: (request: SymbolSearchRequest) => Promise<SymbolMatch[]>;
    getBars(req: CachedBarsRequest): Promise<Bar[]>;
    /** Read any valid, TTL-retained closed overlap without initiating a source request. */
    getCachedBars(req: BarsRequest): Promise<Bar[] | undefined>;
    /**
     * Drop one series, or (with no argument) everything this cache knows of.
     * "Knows of" is literal with an injected persistent store: recency and size
     * are tracked in memory, so keys written by an earlier session are dropped
     * when they are next read and found expired, not by `clear()`. A store that
     * outlives the process is responsible for its own overall quota.
     */
    invalidate(req?: Pick<BarsRequest, 'symbol' | 'exchange' | 'interval' | 'variant'>): Promise<void>;
    clear(): Promise<void>;
    stats(): BarCacheStats;
    private _lookup;
    private _slice;
    private _put;
    private _drop;
    private _evict;
    private _remember;
    private _readEntry;
    private _validEntry;
    private _validBar;
    private _cloneEntry;
    private _writeBacking;
    private _deleteBacking;
    private _restoreLatestBacking;
}
/**
 * Wrap any `DataFeed` in a warm-load bar cache.
 *
 *     const feed = withBarCache(new OpenAlgoDataFeed(cfg), { ttlMs, max, storage });
 *
 * A hit ends at the last closed bar; a live subscription supplies the forming
 * one. A host with none must ask again with `noCache: true` when a hit ends
 * before a bar it has already shown, or its chart steps back to an older close.
 */
export declare function withBarCache(feed: DataFeed, options?: BarCacheOptions): BarCache;
