/**
 * A higher-timeframe view of the chart's own bars, one value per source bar.
 *
 * securitySeries aligns aggregate OHLC values. securityExpression calculates
 * on aggregate bars before alignment, so a rolling window counts requested
 * bars rather than repeated aligned values. securitySeries names its readings:
 *
 * - `offset: 0` (the default) reads the bucket **as it stood at that bar**:
 *   its open so far, high and low so far, the bar's own close, volume so far.
 *   It is what the live bar sees and it never uses a later bar.
 * - `offset: k` reads the bucket that completed `k` buckets before, held
 *   constant across the current one. The classic non-repainting reference,
 *   `close[1]` on the higher timeframe.
 * - `lookahead: true` reads the current bucket's **final** values on every one
 *   of its bars. It uses bars that had not happened yet, which is what the
 *   source it is porting did; it is here so that can be reproduced, not
 *   recommended.
 *
 * Buckets follow the chart's calendar: a day is a day in `timezone`, a week
 * starts on Monday there, and a sub-day interval is anchored to the epoch, or
 * to the session open when `session` is given, which is how an exchange cuts
 * its hourly bars.
 */
import { type Bar, type Bucketing, type IndicatorValues } from '../index.js';
export interface SecurityExpressionOptions {
    timezone?: string;
    session?: string;
    /**
     * confirmed (default) holds the previous observed bucket's result once the
     * next bucket starts. developing calculates with the current partial bucket.
     * lookahead aligns the current bucket's final result onto its earlier bars.
     */
    mode?: 'confirmed' | 'developing' | 'lookahead';
}
export interface SecurityOptions {
    /** The calendar the buckets are cut in. Defaults to the shipped default zone. */
    timezone?: string;
    /** Read each bucket's final values on all of its bars. Default false. */
    lookahead?: boolean;
    /** Read the bucket completed this many buckets ago. Default 0, the current one. */
    offset?: number;
    /**
     * A session window, `'0915-1530'`, that anchors sub-day buckets to the
     * session open instead of the epoch. Without it a 30-minute bucket on a
     * 09:15 open runs 09:00 to 09:30; with it, 09:15 to 09:45.
     */
    session?: string;
}
export interface SecuritySeries {
    open: (number | null)[];
    high: (number | null)[];
    low: (number | null)[];
    close: (number | null)[];
    /** Null on a bucket none of whose bars carried volume. */
    volume: (number | null)[];
    /**
     * Open interest as at the last source bar of the bucket, null where no bar in
     * it carried any. A level rather than a flow, so it is the latest reading and
     * never the sum the way `volume` is.
     */
    oi: (number | null)[];
    /** Time of the first source bar in the bucket being read, UTC seconds. */
    bucketStart: (number | null)[];
    /** True on the first source bar of each bucket. */
    isNew: boolean[];
}
/**
 * The bucket a bar belongs to, as a number equal for every bar in it. Shared
 * with `./timeframe`, whose live tail has to cut a new bar exactly as the fold
 * that computed the held result cut the history.
 */
export declare function keyOf(b: Bucketing, time: number, zone: string, sessionStart: number | null): number;
/** One local day: its index since the epoch, its date, and the UTC span from its first instant to the next day's. */
interface LocalDay {
    index: number;
    year: number;
    month: number;
    date: number;
    from: number;
    to: number;
}
/**
 * The local day of each of a run of instants, asking the zone once per day
 * rather than once per instant: a zone lookup costs about 25 times the
 * arithmetic, and a minute history has hundreds of bars a day. The span's ends
 * are resolved by the zone, so a clock change inside the day stays exact. The
 * returned day is reused between calls.
 */
export declare function localDays(zone: string): (time: number) => Readonly<LocalDay>;
/**
 * `keyOf` for a run of instants, through `localDays`: the same key for every
 * bar, with the zone read once per local day. A calendar bucket pinned to
 * another zone than the chart's can turn inside a chart day, so it keeps the
 * per-bar reading.
 */
export declare function bucketKeys(b: Bucketing, zone: string, sessionStart: number | null): (time: number) => number;
export declare function securitySeries(bars: readonly Bar[], interval: string, options?: SecurityOptions): SecuritySeries;
/**
 * Evaluate on aggregated bars first, then align named columns to source bars.
 * This differs from applying a rolling formula to already aligned OHLC values,
 * which counts each repeated requested value as another observation.
 *
 * The expression must be pure and causal, returning one value per requested
 * bar in each column. Confirmed and lookahead modes evaluate the folded history
 * once; developing mode evaluates every source prefix, with no future source
 * bars, so its cost includes one expression call per source bar. Completed
 * buckets are inferred only when the next observed bucket starts. Missing
 * buckets are not fabricated and the last bucket is never clock-confirmed.
 *
 * Supply bars finer than or equal to the requested interval. This function
 * cannot manufacture lower-timeframe observations from coarser source bars.
 * Source timestamps must increase strictly. Empty data returns {} without
 * invoking the expression. Non-finite expression results become null.
 */
export declare function securityExpression(bars: readonly Bar[], interval: string, expression: (bars: readonly Readonly<Bar>[]) => IndicatorValues, options?: SecurityExpressionOptions): IndicatorValues;
export {};
