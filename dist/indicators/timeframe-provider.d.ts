import { type Bar, type IndicatorBarsProviderAccess, type IndicatorSnapshotRequest, type RequestedBarsSnapshot, type TimeframeFeed } from '../index.js';
/** Availability is provider knowledge, not inferred from the next observed candle. */
export interface TimeframeProviderOptions {
    availability(bar: Readonly<Bar>, request: IndicatorSnapshotRequest): {
        at: number | null;
        confirmed: boolean;
    };
    /** Supply historical value versions, or replay requests are rejected. */
    historicalSnapshot?: (request: IndicatorSnapshotRequest) => Promise<RequestedBarsSnapshot>;
    /** UTC seconds, also used for the five-minute closed-history cache lifetime. */
    now?: () => number;
}
/** Independent, bounded confirmed history, shared requests and a refreshable forming tail. */
export declare function createTimeframeProvider(feed: TimeframeFeed, options: TimeframeProviderOptions): IndicatorBarsProviderAccess;
