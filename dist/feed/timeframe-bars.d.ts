import type { Bar } from '../model/bar.js';
import { type TimeframePlan } from './timeframe-plan.js';
/** Sort, replace repeated source timestamps, then fold only whole source candles. */
export declare function aggregateTimeframeBars(bars: readonly Bar[], plan: TimeframePlan): Bar[];
