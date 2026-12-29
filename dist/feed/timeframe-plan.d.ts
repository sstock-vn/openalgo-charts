import type { SessionCalendar } from './instrument.js';
import type { BarsRequest } from './types.js';
/** A candle label and the half-open observation window it represents. */
export interface TimeframeBucket {
    time: number;
    from: number;
    to: number;
}
/** Native wire token, timestamp convention and declared retention limits. */
export interface TimeframeSource {
    interval: string;
    /** Null means unknown alignment. Such a source can only be used natively. */
    bounds(time: number): TimeframeBucket | null;
    earliest?: number;
    maxBars?: number;
    maxSpanSeconds?: number;
}
/** Host-owned capabilities, including calendar/session/adjustment revision in key. */
export interface TimeframeMarket {
    key: string;
    calendar: SessionCalendar;
    sources: readonly TimeframeSource[];
}
/** Source choice for one requested interval in one market revision. */
export interface TimeframePlan {
    interval: string;
    source: TimeframeSource;
    native: boolean;
    market: TimeframeMarket;
}
/** Prefer a native alias, otherwise the coarsest compatible source with coverage. */
export declare function planTimeframe(request: BarsRequest, market: TimeframeMarket): TimeframePlan;
/** Exchange-session buckets for intraday bars; civil calendar buckets for days and above. */
export declare function timeframeBucketAt(plan: TimeframePlan, time: number): TimeframeBucket | null;
