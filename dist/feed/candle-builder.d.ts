/**
 * Live candle aggregation (ARCHITECTURE.md §10.2). The WS feed does not deliver
 * interval candles: LTP mode gives a tick price (+ last-traded-qty where the
 * broker sends one), Quote mode gives a *cumulative day* volume. This builder
 * buckets ticks into interval OHLC with explicit volume, session-reset, and
 * late-tick policies. Pure and deterministic (no Date/rAF) so it is fully
 * unit-testable.
 */
import type { Bar, UTCSeconds } from '../model/bar.js';
export type VolumeMode = 'ltq-sum' | 'day-delta';
export type LateTickPolicy = 'foldIntoBar' | 'dropOlderThanPrevBar';
/**
 * Two observations of one bucket as one bar: the extremes are the union,
 * since each side saw real prices, and the volume the larger, since volume
 * inside a bar only grows (a bar neither side gave a volume keeps none).
 * Every other field is `base`'s. Which side owns the open, the close and the
 * open interest depends on which one the caller trusts for them, so each
 * caller sets those itself.
 */
export declare function widenBar(base: Bar, observed: Bar): Bar;
export interface CandleBuilderOptions {
    intervalSec: number;
    /** Host calendar bucket, when session lengths or calendar periods vary. */
    bucketStart?: (time: UTCSeconds) => UTCSeconds;
    /** 'ltq-sum' accumulates last-traded-qty; 'day-delta' diffs cumulative day volume. */
    volumeMode: VolumeMode;
    lateTickPolicy: LateTickPolicy;
    /**
     * UTC-seconds of a known session open. Buckets align to it so e.g. 5-minute
     * bars start at 09:15, not at an arbitrary epoch floor. Defaults to 0 (epoch).
     */
    sessionAnchorSec: number;
}
export declare const DEFAULT_CANDLE_BUILDER_OPTIONS: CandleBuilderOptions;
export interface Tick {
    time: UTCSeconds;
    price: number;
    /** Last-traded quantity (LTP mode). */
    ltq?: number;
    /** Cumulative day volume (Quote mode). */
    cumDayVolume?: number;
    /**
     * Open interest as at this tick, where the feed carries it. Unlike the two
     * quantities above it is not accumulated into the bar: it replaces, because
     * it is a level and not a flow (see `Bar.oi`). A feed that does not report it
     * leaves the built bar without one, which is the honest result rather than a
     * zero that reads as "nobody is holding this".
     */
    oi?: number;
}
export interface CandleUpdate {
    bar: Bar;
    /** True when this tick started a new interval bar (append vs mutate-in-place). */
    isNew: boolean;
    /**
     * True while the bar's open, high, low and volume cover only the ticks this
     * builder has seen. A bar is provisional when it was opened from a tick
     * without the builder having streamed the bar before it: a cold start, or a
     * seed from an older bucket, both of which mean the trades between the
     * bucket's true open and the first tick seen were missed. The close is still
     * the latest price. An authoritative bar for the same bucket, from history,
     * corrects the rest through `reconcile`.
     */
    provisional?: boolean;
}
export declare class CandleBuilder {
    private readonly _opts;
    private _current;
    private _cumAtBarStart;
    private _lastCum;
    private _hasCum;
    /** The current bar has received at least one tick, so a rollover from it sees the true open. */
    private _streamed;
    private _provisional;
    constructor(options?: Partial<CandleBuilderOptions>);
    /** Seed with the last historical bar so the first live tick continues it. */
    seed(lastBar: Bar, cumDayVolumeSoFar?: number): void;
    current(): Bar | null;
    /** Whether the current bar is provisional; see `CandleUpdate.provisional`. */
    isProvisional(): boolean;
    /**
     * Adopt an authoritative bar for the current bucket, typically the broker's
     * history for the bar that is still forming.
     *
     * A provisional bar takes the authoritative open, because its own is the
     * first tick this builder happened to see. Every bar takes the union of the
     * extremes, since both sides observed real prices, and the larger volume,
     * since volume inside a bar only grows. The close stays with the ticks: a
     * history snapshot was taken before the request went out, and a price that
     * jumps backwards on every repair is the one thing a live chart must not do.
     *
     * Returns the reconciled bar, or null when the builder holds no bar for that
     * bucket, in which case the caller decides whether to `seed` instead.
     */
    reconcile(authoritative: Bar): Bar | null;
    /** Bucket-start (bar-open) time for a tick, aligned to the session anchor. */
    bucketStart(time: UTCSeconds): UTCSeconds;
    /**
     * Feed one tick. Returns the affected bar (mutated current or a fresh one),
     * or `null` if the tick was dropped by the late-tick policy.
     */
    onTick(tick: Tick): CandleUpdate | null;
    private _foldInto;
    /**
     * A tick's own quantity counts in 'ltq-sum'; otherwise its cumulative day
     * total gives the bar's volume. The total is tracked whenever a tick carries
     * one, so a stream that drops the quantity on some frames falls back to it
     * without counting a trade twice. A tick with neither adds nothing, as it
     * always has: a host on such a stream fills the volume from history, and a
     * host that wants it reported unknown says so itself (OpenAlgoLiveDataFeed).
     */
    private _volumeForNewBar;
    private _volumeForSameBar;
}
