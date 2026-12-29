import type { Bar } from '../model/bar.js';
import type { BarsPage, BarsPageRequest, BarsRequest, DataFeed } from './types.js';
/** Limits apply to each pool, whose identity belongs to one data feed. */
export interface HistoryRequestPoolOptions {
    maxConcurrent?: number;
    timeoutMs?: number;
}
/** Also fences adapters that do not honor an aborted fetch or body read. */
export declare function withHistoryDeadline<T>(req: {
    signal?: AbortSignal | undefined;
    timeoutMs?: number | undefined;
}, run: (signal: AbortSignal) => Promise<T>): Promise<T>;
/**
 * Shares in-flight historical requests while each consumer owns its lifetime.
 * Higher priorities run first among queued work; active work is not preempted.
 */
export declare class HistoryRequestPool {
    private readonly _feed;
    private readonly _max;
    private readonly _timeout;
    private readonly _jobs;
    private _active;
    private _draining;
    constructor(feed: DataFeed, options?: HistoryRequestPoolOptions);
    getBars(req: BarsRequest, priority?: number): Promise<Bar[]>;
    getBarsPage(req: BarsPageRequest, priority?: number): Promise<BarsPage>;
    private _request;
    private _remove;
    private _finish;
    private _drain;
}
/** Reuse one pool only for consumers of this exact feed instance. */
export declare function sharedHistoryRequests(feed: DataFeed): HistoryRequestPool;
