/**
 * Tick aggregation (ARCHITECTURE.md 10.2). Aggregates raw trade ticks into
 * bars on a chosen bucketing: clock interval, calendar period, tick count, or
 * traded volume. Incremental and deterministic, so it works live and is
 * unit-testable.
 *
 * This is the foundation for tick / volume timeframes and (with classified
 * bid/ask ticks) for the footprint aggregator. Tick-count and volume bars need
 * real trade ticks: OHLCV alone can't produce them.
 *
 * The bucketing rules themselves live in `./intervals`, which is also where a
 * host registers its own interval codes; this class just applies one.
 */
import type { Bar } from '../model/bar.js';
import { type Bucketing } from './intervals.js';
export type { TickTimeframe } from './intervals.js';
export interface AggTick {
    time: number;
    price: number;
    qty: number;
    /**
     * Open interest as at this tick, where the feed carries it. Carried onto the
     * bar as the latest reading rather than accumulated: see `Bar.oi`.
     */
    oi?: number;
}
export interface BarUpdate {
    bar: Bar;
    isNew: boolean;
}
export interface TickBarOptions {
    /**
     * Zone a calendar bucket resolves in when the bucketing did not pin its own.
     * Pass the chart's configured timezone: a month boundary is local midnight on
     * the first, and which instant that is depends on where the exchange is.
     */
    timezone?: string | undefined;
}
export declare class TickBarAggregator {
    private readonly _tf;
    private readonly _zone;
    private _cur;
    private _count;
    constructor(tf: Bucketing, options?: TickBarOptions);
    current(): Bar | null;
    /**
     * Continue a historical bar instead of opening a fresh one on the first tick.
     * Time-bucketed modes only: a count-driven bar cannot be resumed, because the
     * trades that filled it were never counted here.
     */
    seed(lastBar: Bar): void;
    onTick(tick: AggTick): BarUpdate;
}
