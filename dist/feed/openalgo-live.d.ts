/**
 * Composed OpenAlgo live data feed. Implements the full
 * `DataFeed` contract by combining history (REST), live ticks (WS), and a
 * per-subscription aggregator, so `subscribeBars()` actually delivers live
 * interval bars instead of being a no-op trap.
 */
import type { Bar } from '../model/bar.js';
import type { BarsRequest, BarSubscriptionOptions, DataFeed, LiveBarMeta, MarketDepth, SymbolMatch, SymbolSearchRequest, UnsubscribeFn } from './types.js';
import { type OpenAlgoConfig } from './openalgo-rest.js';
import { type OpenAlgoWsConfig, type SocketFactory } from './openalgo-ws.js';
import { type VolumeMode } from './candle-builder.js';
export interface OpenAlgoLiveConfig extends OpenAlgoConfig {
    /** WS proxy URL, e.g. ws://127.0.0.1:8765. */
    wsUrl: string;
    /**
     * Volume accounting for the live candle builder (default 'ltq-sum').
     *
     * 'day-delta' also selects the wire mode: a cumulative day volume only exists
     * on the Quote stream, so this feed subscribes Quote rather than LTP for it.
     */
    volumeMode?: VolumeMode;
    /**
     * Zone calendar intervals bucket in (default IST). Should be the chart's
     * configured timezone: a monthly bar opens at local midnight on the first,
     * and that instant differs by exchange.
     */
    timezone?: string;
    /**
     * Default book depth for `subscribeDepth`, broker-dependent (5/20/30/50).
     * Omitted leaves it to the broker, which is what this feed always did.
     * A per-call `opts.depthLevel` overrides it.
     */
    depthLevel?: number;
    /** Inject a custom socket (tests, React Native, non-browser runtimes). */
    socketFactory?: SocketFactory;
    /**
     * Socket policy, passed straight to `OpenAlgoWsFeed`. Present because the
     * handshake gate, the liveness watchdog and the backoff all have escape
     * hatches that were otherwise unreachable through this composed feed: a proxy
     * build that answers nothing needs `auth: { requireAck: false }`, and a host
     * with no way to say so would just see a chart that never receives a tick.
     */
    reconnect?: OpenAlgoWsConfig['reconnect'];
    auth?: OpenAlgoWsConfig['auth'];
    heartbeat?: OpenAlgoWsConfig['heartbeat'];
}
/**
 * Seconds per bar for a fixed-length interval code, e.g. `D` -> 86400,
 * `1m` -> 60, `1h` -> 3600.
 *
 * Throws `UnknownIntervalError` for a code nothing recognises, and a plain
 * error for a calendar or count-driven code, which has no seconds to give.
 * It used to answer 60 for both, which drew minute bars under whatever label
 * the caller thought it had asked for.
 *
 * Prefer `resolveInterval()` and `bucketStartOf()`: they cover every registered
 * code, not just the ones that happen to have a fixed length.
 */
export declare function intervalToSeconds(interval: string): number;
export declare class OpenAlgoLiveDataFeed implements DataFeed {
    private readonly _rest;
    private readonly _ws;
    private readonly _volumeMode;
    private readonly _timezone;
    private readonly _depthLevel;
    /** Wire mode ticks arrive on, decided once by `volumeMode`. */
    private readonly _tickMode;
    /** Reference counts per `mode:symbol:exchange`, so one consumer leaving cannot cut the rest off. */
    private readonly _subs;
    constructor(config: OpenAlgoLiveConfig);
    /**
     * Take a share in the remote subscription for this stream, subscribing only
     * if nobody held one, and hand back a release that unsubscribes remotely only
     * when the last holder lets go.
     *
     * Depth is negotiated upward: a consumer needing 20 levels re-subscribes
     * at 20 rather than living with the 5 an earlier one asked for. It is never
     * negotiated back down while consumers remain, because shrinking a book under
     * a consumer that is still reading it is the failure this method exists to
     * prevent, and the extra levels cost only bandwidth. The high-water mark is
     * per entry, so it resets when the last holder leaves.
     */
    private _acquire;
    getBars(req: BarsRequest): Promise<Bar[]>;
    searchSymbols(request: SymbolSearchRequest): Promise<SymbolMatch[]>;
    /**
     * Live bars: WS tick -> aggregator -> onBar (mutated/append bar). The tick
     * stream is LTP, or Quote when `volumeMode` is 'day-delta' and the bar
     * therefore needs a cumulative day volume.
     *
     * Fixed intervals go through `CandleBuilder`, which carries the late-tick
     * policy; calendar, tick-count and volume intervals go through
     * `TickBarAggregator`, which is the one that knows those boundaries.
     *
     * Pass `opts.seedFrom` (the last history bar) to continue that bar's bucket
     * seamlessly instead of starting a fresh one, and `opts.cumDayVolumeSoFar` so
     * a `day-delta` builder diffs against the right baseline. Seeding applies to
     * time-bucketed intervals: a count-driven bar cannot resume a historical one.
     */
    subscribeBars(req: BarsRequest, onBar: (bar: Bar, meta?: LiveBarMeta) => void, opts?: BarSubscriptionOptions): UnsubscribeFn;
    /** A broker may omit the tick timestamp; never bucket at the epoch, use now. */
    private static _tickTime;
    private _candleReader;
    private _aggregatorReader;
    /**
     * Live book. `opts.depthLevel` requests a book depth (broker-dependent:
     * 5/20/30/50), falling back to the feed's configured default and then to
     * whatever the broker sends unasked, which is what this method always did.
     * The socket has accepted a depth level all along; only the composed feed had
     * no way to name one.
     */
    subscribeDepth(req: BarsRequest, onDepth: (depth: MarketDepth) => void, opts?: {
        depthLevel?: number;
    }): UnsubscribeFn;
    close(): void;
}
