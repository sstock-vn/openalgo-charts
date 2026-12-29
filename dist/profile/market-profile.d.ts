/**
 * Market Profile / TPO (Time Price Opportunity): ARCHITECTURE.md §6A, Family C.
 *
 * Groups bars into sessions (day / week / month / composite), splits each
 * session into fixed-length time blocks ("periods", one letter each), and counts
 * how many periods traded at each price. Derives the Point of Control, Value
 * Area, Initial Balance, single prints, tails, range extension, day / open type
 * and the developing POC-VA track, plus volume at price.
 *
 * Pure and deterministic (no Date.now / Math.random), so it is fully
 * unit-testable and derivable from intraday OHLCV bars alone.
 */
import type { Bar } from '../model/bar.js';
export type MarketProfileSession = 'day' | 'week' | 'month' | 'composite';
/**
 * A session window in minutes from local midnight. `end <= start` means the
 * window crosses midnight (an overnight session), which is why the test below is
 * a wrap-aware range check rather than a plain `>= start && < end`.
 *
 * "Local" is `zone` when the window names one, and `MarketProfileOptions.timezone`
 * otherwise. A window that names its own zone selects the same real instants
 * whatever the rest of the profile is read on.
 */
export interface SessionWindow {
    /** Minutes from midnight, 0..1439. Equal start and end means all hours. */
    startMinute: number;
    endMinute: number;
    /** Shown on the chart when the renderer draws a session label. */
    name?: string;
    /**
     * IANA zone the two minute counts are written in. Omitted means "read them on
     * `MarketProfileOptions.timezone`", which is what a caller hand-writing a
     * window for their own market wants. This module is a pure calculation and is
     * never handed the chart, so a host that wants the two to agree passes
     * `chart.timezone()` into the options.
     */
    zone?: string;
}
/**
 * Named windows, each written in the clock of the market it belongs to.
 *
 * The zone is half the definition, not decoration. `us-regular` as a bare 1140
 * was unreadable as "09:30 New York", and it silently froze the US session at
 * whatever offset New York happened to have on the day the number was written,
 * so it opened an hour early for the five winter months. Written as 09:30 in
 * America/New_York it follows the exchange through both changeovers.
 *
 * The bands are the same partition of the day as before, re-expressed: London
 * and New York keep exactly the instants they selected under DST (where the old
 * numbers were right) and gain the hour the old numbers lost in winter.
 *
 * `all-hours` names no zone because it never reads one: an empty window
 * (`start === end`) short-circuits before any clock is consulted.
 */
export declare const TRADING_HOURS: Record<string, SessionWindow>;
export interface MarketProfileOptions {
    /**
     * Instrument tick size: the finest price increment (Nifty: 0.1). One that
     * is not above 0 falls back to the default, 0.05.
     */
    tickSize: number;
    /**
     * Ticks per TPO row, so row height is `tickSize * rowTicks`. This is the
     * multiplier a trader thinks in: 2-point rows on a 0.1-tick instrument is
     * `2 / 0.1 = 20`. Keeping it separate from `tickSize` means widening rows
     * never means lying about the instrument's real tick.
     */
    rowTicks: number;
    /** Session grouping. `composite` builds one profile over all bars. */
    session: MarketProfileSession;
    /** TPO period length in minutes: one letter per period. */
    blockMinutes: number;
    /** Value-area fraction of total TPOs (0..1). */
    valueAreaPercent: number;
    /** Number of opening periods that form the Initial Balance. */
    initialBalancePeriods: number;
    /** Restrict each session to this window. Bars outside it are dropped. */
    window?: SessionWindow;
    /**
     * IANA zone the session / day / week / month calendar resolves on. Defaults to
     * `Asia/Kolkata`, so a caller who passes nothing gets what it always did.
     *
     * A `window` that names its own zone overrides this for both the window test
     * and the bucketing, because a session must not be cut in half by the clock
     * someone happens to be reading the chart on.
     */
    timezone?: string;
    /**
     * Merge consecutive sessions into one profile (1 = off). With
     * `session: 'day'`, 5 gives a rolling weekly composite.
     */
    compositeSessions: number;
    /**
     * Minimum run of consecutive single prints that promotes a buying / selling
     * tail at a session extreme. 0 disables tail detection.
     */
    tailEdges: number;
}
export declare const DEFAULT_MARKET_PROFILE_OPTIONS: MarketProfileOptions;
/**
 * Ticks per row for a desired row height: `rowTicksFor(2, 0.1)` is 20.
 * Saves callers from writing the division (and from off-by-one float dust).
 */
export declare function rowTicksFor(rowSize: number, tickSize: number): number;
export interface MarketProfileLevel {
    price: number;
    /** Distinct periods (TPOs) that traded at this price. */
    count: number;
    /** Period letters at this price, in period order (e.g. `"ABF"`). */
    letters: string;
    /** Period indices at this price: the renderer colours blocks from these. */
    periods: number[];
    /** Volume traded at this price (each bar's volume split across its range). */
    volume: number;
}
/** One time block within a session. */
export interface MarketProfilePeriod {
    /** 0-based index within the session. */
    index: number;
    letter: string;
    /** UTC seconds covered by this block. */
    startTime: number;
    endTime: number;
    high: number;
    low: number;
    volume: number;
}
/** POC / value area as they stood at the close of each period. */
export interface DevelopingValue {
    periodIndex: number;
    /** UTC seconds at which this snapshot became current. */
    time: number;
    poc: number;
    vah: number;
    val: number;
}
/**
 * Classic market-profile day types.
 * `normal`: a wide initial balance the rest of the day stays inside.
 * `normal-variation`: range extends to roughly 1.5-2x the initial balance.
 * `trend`: one-way extension, small IB relative to the range.
 * `double-distribution`: two separated high-volume nodes with a thin middle.
 * `neutral`: extension on both sides of the initial balance.
 */
export type DayType = 'normal' | 'normal-variation' | 'trend' | 'double-distribution' | 'neutral';
/**
 * How the session opened.
 * `drive`: opens at an extreme and runs one way without looking back.
 * `test-drive`: probes one side first, then drives the other.
 * `rejection-reverse`: pushes one way, fails, reverses back through the open.
 * `auction`: rotates around the open with no conviction.
 */
export type OpenType = 'drive' | 'test-drive' | 'rejection-reverse' | 'auction';
export interface MarketProfileSessionResult {
    /** UTC seconds of the session's first and last bar. */
    startTime: number;
    endTime: number;
    /** Window name when one was applied: the renderer's session label. */
    label?: string | undefined;
    /** Price levels, sorted high -> low. */
    levels: MarketProfileLevel[];
    /** Point of control (price with the most TPOs). */
    poc: number;
    /** Value-area high / low. */
    vah: number;
    val: number;
    /** Session extremes. */
    high: number;
    low: number;
    /** The session's opening and closing trade price. */
    open: number;
    close: number;
    /** Number of periods (letters) in the session. */
    periods: number;
    /** Per-period detail, in order. */
    periodDetail: MarketProfilePeriod[];
    /** Initial balance: price range of the opening `initialBalancePeriods`. */
    initialBalance: {
        high: number;
        low: number;
    };
    /** How far price extended beyond the initial balance each way (0 when none). */
    rangeExtension: {
        up: number;
        down: number;
    };
    /** Prices that printed a single TPO away from the session extremes. */
    singlePrints: number[];
    /** Runs of single prints at the extremes, when `tailEdges` promotes them. */
    buyingTail: {
        high: number;
        low: number;
    } | null;
    sellingTail: {
        high: number;
        low: number;
    } | null;
    /** True when the session high / low printed more than one TPO (weak extreme). */
    poorHigh: boolean;
    poorLow: boolean;
    /** POC / VA after each period closed: the developing track. */
    developing: DevelopingValue[];
    dayType: DayType;
    openType: OpenType;
    /** Volume-weighted POC (most volume, as opposed to the most time). */
    volumePoc: number;
    /** Total traded volume in the session. */
    totalVolume: number;
}
export interface MarketProfileResult {
    sessions: MarketProfileSessionResult[];
    options: MarketProfileOptions;
}
/** Period index -> TPO letter (`A`-`Z`, then `a`-`z`, then wraps). */
export declare function tpoLetter(period: number): string;
/**
 * Wrap-aware window test, so an overnight session is one window, not two.
 *
 * `zone` is the chart's configured timezone and is only consulted when the
 * window does not name one of its own.
 */
export declare function inWindow(utcSeconds: number, w: SessionWindow, zone?: string): boolean;
/**
 * UTC seconds at which the session holding `time` opened: today's window open
 * when that has passed, otherwise yesterday's, so an overnight session keeps one
 * anchor across midnight. Tier-internal; the footprint letters its bars from it
 * so they agree with the market profile's periods.
 */
export declare function sessionOpen(time: number, w: SessionWindow, zone?: string): number;
/** Internal identity shared by the renderer's per-session display overrides. */
export declare function profileSessionIdentity(time: number, options: MarketProfileOptions): string;
/**
 * Market profiles for `bars`, one per session (see {@link MarketProfileOptions}).
 * Out-of-range options are repaired rather than refused: a `tickSize` not
 * above 0 falls back to 0.05; `rowTicks`, `initialBalancePeriods` and
 * `compositeSessions` are floored to a whole number of at least 1;
 * `blockMinutes` is rounded to whole seconds, at least one; and
 * `valueAreaPercent` is clamped to 0..1. `result.options` echoes the repaired
 * `rowTicks`. The footprint, which shares `rowTicks`, throws instead.
 */
export declare function computeMarketProfile(bars: readonly Bar[], options?: Partial<MarketProfileOptions>): MarketProfileResult;
/**
 * Prior-session levels no later session has traded back through: the "naked"
 * POC / VAH / VAL that so often act as magnets. Oldest first, each tagged with
 * the session it came from.
 */
export declare function nakedLevels(result: MarketProfileResult): {
    time: number;
    price: number;
    kind: 'poc' | 'vah' | 'val';
}[];
/** Round a price onto the profile's row grid: handy for hit-testing. */
export declare function rowOf(price: number, options: MarketProfileOptions): number;
