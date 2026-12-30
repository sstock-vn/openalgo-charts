import type { BarsRequest, DataFeed } from './types.js';
import { type TimeframeMarket, type TimeframePlan } from './timeframe-plan.js';
/** Capabilities must be loaded by the host before this synchronous lookup. */
export interface TimeframeFeedOptions {
    market(request: BarsRequest): TimeframeMarket;
    /** UTC seconds; injectable for deterministic hosts. */
    now?: () => number;
}
/** Opt-in resampling, with ownership limited to this wrapper's requests and streams. */
export interface TimeframeFeed extends DataFeed {
    resolve(request: BarsRequest): TimeframePlan;
    destroy(): void;
}
/** Derive only compatible whole candles; never upsample an unavailable source. */
export declare function withTimeframes(feed: DataFeed, options: TimeframeFeedOptions): TimeframeFeed;
