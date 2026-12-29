import type { Bar } from '../model/bar.js';
import type { BarsRequest, BarSubscriptionOptions, DataFeed, UnsubscribeFn } from './types.js';
/** Schedules a repeating callback and returns an unsubscribe. Inject in tests. */
export type FeedScheduler = (cb: () => void, intervalMs: number) => UnsubscribeFn;
/**
 * Deterministic, in-memory data feed for tests and demos. No network.
 * Generates a reproducible synthetic OHLC walk from a fixed seed so that
 * pixel-diff and unit tests are stable across runs (no Math.random / Date.now).
 * It serves only its default series: a request naming another data variant is
 * refused with a `DataVariantUnsupportedError`.
 */
export declare class FakeDataFeed implements DataFeed {
    private readonly intervalSec;
    private readonly _schedule;
    constructor(intervalSec?: number, scheduler?: FeedScheduler);
    getBars(req: BarsRequest): Promise<Bar[]>;
    /**
     * Emit deterministic synthetic bars on the scheduler (default: a 1s
     * setInterval). This actually streams, so feature detection
     * (`if (feed.subscribeBars)`) is honest. Pass a manual scheduler to drive it
     * by hand in tests, and `opts.tickMs` to change the cadence.
     */
    subscribeBars(req: BarsRequest, onBar: (bar: Bar) => void, opts?: BarSubscriptionOptions & {
        tickMs?: number;
    }): UnsubscribeFn;
}
/** Pure, seeded synthetic bar generator (deterministic: no global randomness). */
export declare function generateBars(startTime: number, count: number, intervalSec: number): Bar[];
