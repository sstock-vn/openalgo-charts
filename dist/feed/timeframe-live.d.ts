import type { Bar } from '../model/bar.js';
import type { BarsRequest, BarSubscriptionOptions, DataFeed, LiveBarMeta } from './types.js';
import { type TimeframePlan } from './timeframe-plan.js';
/** Active-bucket contributions only; late corrections wait for the next authoritative refresh. */
export declare function subscribeTimeframe(feed: DataFeed, req: BarsRequest, plan: TimeframePlan, onBar: (bar: Bar, meta?: LiveBarMeta) => void, options: BarSubscriptionOptions, now: number): () => void;
