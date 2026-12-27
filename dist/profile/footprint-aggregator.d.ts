/**
 * Streaming footprint aggregator (ARCHITECTURE.md §6A, §9.4). Ingests classified
 * trade ticks (price, qty, bid/ask) and aggregates them into footprint bars on a
 * timeframe (interval / tick-count / volume): the live orderflow pipeline.
 * Incremental: the current bar updates per tick; a new bar opens at the boundary.
 *
 * Requires classified bid/ask trade ticks. OpenAlgo doesn't store these by
 * default, so feed it from a live WS classifier or a tick-recorder backend.
 */
import type { FootprintBar } from './profile-model.js';
import { type ClassifiedTrade, type FootprintBuildOptions } from './footprint.js';
import type { TickTimeframe } from '../feed/tick-aggregator.js';
export interface FootprintTick extends ClassifiedTrade {
    time: number;
}
export interface FootprintUpdate {
    bar: FootprintBar;
    isNew: boolean;
}
export declare class FootprintAggregator {
    private readonly _tf;
    private readonly _tickSize;
    private readonly _rowTicks;
    private readonly _rowSize;
    private readonly _minSize;
    private _time;
    private _cells;
    private _ticks;
    private _delta;
    private _minDelta;
    private _maxDelta;
    private _count;
    private _prints;
    private _volume;
    private _open;
    private _lastTickTime;
    private _openPrice;
    private _high;
    private _low;
    private _close;
    /**
     * `rowTicks` widens each brick to `tickSize * rowTicks`: the same multiplier
     * the market profile uses, so an instrument's real tick stays honest while the
     * ladder stays readable. Nifty at 0.1 with 2-point bricks is `(tf, 0.1, 20)`.
     */
    constructor(tf: TickTimeframe, tickSize: number, rowTicks?: number, options?: FootprintBuildOptions);
    private _snapshot;
    current(): FootprintBar | null;
    /**
     * An interval bar covers [start, start + seconds): a tick stamped exactly on a
     * boundary opens the next bar, never the one that just ended.
     */
    private _intervalKey;
    /**
     * Ticks must arrive in timestamp order (equal timestamps are accepted).
     * Count/volume bars coalesce trades sharing their opening timestamp until
     * time advances, so chart time keys remain unique. Such bars may exceed the
     * requested count/volume; volume trades are never split between bars. Count and
     * volume bars close on every print, filtered or not.
     */
    onTick(tick: FootprintTick): FootprintUpdate;
}
